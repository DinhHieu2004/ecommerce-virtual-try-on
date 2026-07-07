import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8888/api/v1";
const USER_PREFIX = __ENV.USER_PREFIX || "loadtest";
const USER_COUNT = Number(__ENV.USER_COUNT || 1000);
const START_INDEX = Number(__ENV.START_INDEX || 1);
const PASSWORD = __ENV.PASSWORD || "Password123";
const TARGET_VUS = Number(__ENV.TARGET_VUS || 1000);

export const options = {
  scenarios: {
    login_and_my_info: {
      executor: "ramping-vus",
      stages: [
        { duration: __ENV.RAMP_UP || "30s", target: Math.min(100, TARGET_VUS) },
        { duration: __ENV.RAMP_TO_TARGET || "1m", target: TARGET_VUS },
        { duration: __ENV.HOLD || "2m", target: TARGET_VUS },
        { duration: __ENV.RAMP_DOWN || "30s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1500"],
  },
};

function usernameForVu(vu) {
  const number = START_INDEX + ((vu - 1) % USER_COUNT);
  return `${USER_PREFIX}_${String(number).padStart(6, "0")}`;
}

export default function () {
  const loginResponse = http.post(
    `${BASE_URL}/identity/auth/token`,
    JSON.stringify({
      username: usernameForVu(__VU),
      password: PASSWORD,
    }),
    { headers: { "Content-Type": "application/json" } },
  );

  let token = "";
  try {
    token = JSON.parse(loginResponse.body).result?.token || "";
  } catch {
    token = "";
  }

  check(loginResponse, {
    "login status 200": (res) => res.status === 200,
    "login has token": () => Boolean(token),
  });

  if (token) {
    const myInfoResponse = http.get(`${BASE_URL}/identity/users/my-info`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    check(myInfoResponse, {
      "my-info status 200": (res) => res.status === 200,
      "my-info has user": (res) => {
        try {
          return Boolean(JSON.parse(res.body).result?.username);
        } catch {
          return false;
        }
      },
    });
  }

  sleep(1);
}
