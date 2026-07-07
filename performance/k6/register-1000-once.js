import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";
import { Rate } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8888/api/v1";
const USER_PREFIX = __ENV.USER_PREFIX || "loadtest_register";
const USER_COUNT = Number(__ENV.USER_COUNT || 1000);
const START_INDEX = Number(__ENV.START_INDEX || 1);
const PASSWORD = __ENV.PASSWORD || "Password123";
const VUS = Number(__ENV.VUS || 1000);
const DEBUG_FAILURES = (__ENV.DEBUG_FAILURES || "true").toLowerCase() === "true";
const DEBUG_FAILURE_LIMIT = Number(__ENV.DEBUG_FAILURE_LIMIT || 10);

const registrationFailed = new Rate("registration_failed");
let loggedFailures = 0;

export const options = {
  scenarios: {
    register_1000_once: {
      executor: "shared-iterations",
      vus: VUS,
      iterations: USER_COUNT,
      maxDuration: __ENV.MAX_DURATION || "3m",
      gracefulStop: "10s",
    },
  },
  thresholds: {
    registration_failed: ["rate<0.10"],
    http_req_duration: ["p(95)<3000"],
  },
};

http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 400));

function padUserNumber(value) {
  return String(value).padStart(6, "0");
}

function userForIteration(iteration) {
  const number = START_INDEX + iteration;
  const suffix = padUserNumber(number);
  return {
    username: `${USER_PREFIX}_${suffix}`,
    password: PASSWORD,
    email: `${USER_PREFIX}_${suffix}@example.test`,
    firstName: "Load",
    lastName: suffix,
    dob: "1995-01-01",
    city: "Ho Chi Minh",
  };
}

export default function () {
  const user = userForIteration(exec.scenario.iterationInTest);
  const response = http.post(`${BASE_URL}/identity/users/registration`, JSON.stringify(user), {
    headers: { "Content-Type": "application/json" },
  });

  const ok = isRegistrationOk(response);
  registrationFailed.add(!ok);

  if (!ok && DEBUG_FAILURES && loggedFailures < DEBUG_FAILURE_LIMIT) {
    loggedFailures += 1;
    console.error(
      `registration failed status=${response.status} username=${user.username} body=${String(response.body).slice(0, 1000)}`
    );
  }

  check(response, {
    "registration ok or already exists": () => ok,
  });

  sleep(0.1);
}

function isRegistrationOk(res) {
  if (res.status === 200 || res.status === 201) return true;

  try {
    const body = JSON.parse(res.body);
    if (body.code === 1002) return true;
    return String(body.message || "").toLowerCase().includes("existed");
  } catch {
    return false;
  }
}
