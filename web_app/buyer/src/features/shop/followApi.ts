import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";

export async function followUser(userId: string) {
  return httpClient.post(API.PROFILE.FOLLOW(userId));
}

export async function unfollowUser(userId: string) {
  return httpClient.delete(API.PROFILE.FOLLOW(userId));
}

export async function checkIsFollowing(userId: string): Promise<boolean> {
  const response = await httpClient.get<{ result: boolean }>(API.PROFILE.IS_FOLLOWING(userId));
  return response.data.result;
}
