package com.xps.payment.configuration;

import java.text.ParseException;
import java.time.Instant;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

import com.nimbusds.jwt.SignedJWT;

@Component
public class CustomJwtDecoder implements JwtDecoder {
    @Override
    public Jwt decode(String token) throws JwtException {
        try {
            SignedJWT signedJWT = SignedJWT.parse(token);
            Instant issuedAt = signedJWT.getJWTClaimsSet().getIssueTime() != null
                    ? signedJWT.getJWTClaimsSet().getIssueTime().toInstant()
                    : Instant.now();
            Instant expiresAt = signedJWT.getJWTClaimsSet().getExpirationTime() != null
                    ? signedJWT.getJWTClaimsSet().getExpirationTime().toInstant()
                    : Instant.now().plusSeconds(3600);

            return new Jwt(
                    token,
                    issuedAt,
                    expiresAt,
                    signedJWT.getHeader().toJSONObject(),
                    signedJWT.getJWTClaimsSet().getClaims());

        } catch (ParseException e) {
            throw new JwtException("Invalid token");
        }
    }
}
