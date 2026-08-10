package com.xps.file.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;

import com.xps.file.entity.FileMgmt;
import com.xps.file.entity.FileStatus;
import com.xps.file.exception.AppException;
import com.xps.file.exception.ErrorCode;
import com.xps.file.repository.FileMgmtRepository;
import com.xps.file.repository.FileRepository;

@ExtendWith(MockitoExtension.class)
class FileServiceTest {

    @Mock
    FileRepository fileRepository;

    @Mock
    FileMgmtRepository fileMgmtRepository;

    @InjectMocks
    FileService fileService;

    @Test
    void downloadRepairsLegacyMetadataInsteadOfReturning404() throws IOException {
        String fileName = "legacy.png";
        FileMgmt metadata = FileMgmt.builder().id(fileName).contentType("image/png").status(null).build();
        ByteArrayResource resource = new ByteArrayResource(new byte[] {1, 2, 3});
        when(fileRepository.read(fileName)).thenReturn(resource);
        when(fileMgmtRepository.findById(fileName)).thenReturn(Optional.of(metadata));

        var result = fileService.download(fileName);

        assertThat(result.resource()).isSameAs(resource);
        assertThat(result.contentType()).isEqualTo("image/png");
        assertThat(metadata.getStatus()).isEqualTo(FileStatus.READY);
        verify(fileMgmtRepository).save(metadata);
    }

    @Test
    void downloadServesLegacyPhysicalFileWithoutMetadata() throws IOException {
        String fileName = "orphan.webp";
        ByteArrayResource resource = new ByteArrayResource(new byte[] {4, 5, 6});
        when(fileRepository.read(fileName)).thenReturn(resource);
        when(fileRepository.resolveContentType(fileName)).thenReturn("application/octet-stream");
        when(fileMgmtRepository.findById(fileName)).thenReturn(Optional.empty());

        var result = fileService.download(fileName);

        assertThat(result.resource()).isSameAs(resource);
        assertThat(result.contentType()).isEqualTo("application/octet-stream");
        verify(fileMgmtRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void downloadMarksMetadataMissingOnlyWhenPhysicalFileIsGone() throws IOException {
        String fileName = "missing.png";
        FileMgmt metadata = FileMgmt.builder().id(fileName).status(FileStatus.READY).build();
        when(fileRepository.read(fileName)).thenReturn(null);
        when(fileMgmtRepository.findById(fileName)).thenReturn(Optional.of(metadata));

        assertThatThrownBy(() -> fileService.download(fileName))
                .isInstanceOf(AppException.class)
                .satisfies(error -> assertThat(((AppException) error).getErrorCode()).isEqualTo(ErrorCode.FILE_NOT_FOUND));

        assertThat(metadata.getStatus()).isEqualTo(FileStatus.MISSING);
        verify(fileMgmtRepository).save(metadata);
    }
}
