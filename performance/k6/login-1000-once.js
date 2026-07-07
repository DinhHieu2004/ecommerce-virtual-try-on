import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";
import { Rate } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8888/api/v1";
const USER_PREFIX = __ENV.USER_PREFIX || "loadtest";
const USER_COUNT = Number(__ENV.USER_COUNT || 1000);
const START_INDEX = Number(__ENV.START_INDEX || 1);
const PASSWORD = __ENV.PASSWORD || "Password123";
const VUS = Number(__ENV.VUS || 1000);
const DEBUG_FAILURES = (__ENV.DEBUG_FAILURES || "true").toLowerCase() === "true";
const DEBUG_FAILURE_LIMIT = Number(__ENV.DEBUG_FAILURE_LIMIT || 10);

const loginFailed = new Rate("login_failed");
let loggedFailures = 0;

export const options = {
  scenarios: {
    login_1000_once: {
      executor: "shared-iterations",
      vus: VUS,
      iterations: USER_COUNT,
      maxDuration: __ENV.MAX_DURATION || "2m",
      gracefulStop: "10s",
    },
  },
  thresholds: {
    login_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<2000"],
  },
};

function usernameForIteration(iteration) {
  const number = START_INDEX + iteration;
  return `${USER_PREFIX}_${String(number).padStart(6, "0")}`;
}

export default function () {
  const username = usernameForIteration(exec.scenario.iterationInTest);
  const response = http.post(
    `${BASE_URL}/identity/auth/token`,
    JSON.stringify({
      username,
      password: PASSWORD,
    }),
    { headers: { "Content-Type": "application/json" } }
  );

  const token = readToken(response);
  const ok = response.status === 200 && Boolean(token);
  loginFailed.add(!ok);

  if (!ok && DEBUG_FAILURES && loggedFailures < DEBUG_FAILURE_LIMIT) {
    loggedFailures += 1;
    console.error(
      `login failed status=${response.status} username=${username} body=${String(response.body).slice(0, 1000)}`
    );
  }

  check(response, {
    "login status 200": () => response.status === 200,
    "login has token": () => Boolean(token),
  });

  sleep(0.1);
}

function readToken(response) {
  try {
    return JSON.parse(response.body).result?.token || "";
  } catch {
    return "";
  }
}
