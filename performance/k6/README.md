# Admin/API performance tests with k6

These scripts test through the API gateway by default:

```text
http://localhost:8888/api/v1
```

Install k6 first, then run from this folder.

## 1. Create test users

This calls the real registration API, so identity-service and profile-service must be running.

```powershell
k6 run .\register-users.js
```

Useful overrides:

```powershell
$env:BASE_URL="http://localhost:8888/api/v1"
$env:USER_COUNT="1000"
$env:USER_PREFIX="loadtest"
$env:PASSWORD="Password123"
k6 run .\register-users.js
```

If the registration run fails, enable response logging for a few failed requests:

```powershell
$env:DEBUG_FAILURES="true"
$env:DEBUG_FAILURE_LIMIT="5"
k6 run .\register-users.js
```

Generated users are deterministic:

```text
loadtest_000001 / Password123
loadtest_000002 / Password123
...
loadtest_001000 / Password123
```

## 2. Test 1000 concurrent registrations

For a near-simultaneous burst where 1000 users register once:

```powershell
$env:BASE_URL="http://localhost:8888/api/v1"
$env:USER_COUNT="10"
$env:VUS="10"
$env:USER_PREFIX="loadtest_register_26"
$env:PASSWORD="Password123"
k6 run .\register-1000-once.js
```

Use a fresh `USER_PREFIX` or `START_INDEX` for each clean run:

```powershell
$env:USER_PREFIX="loadtest_register_run2"
k6 run .\register-1000-once.js
```

This test includes the real registration side effects: identity user creation, profile creation, and notification event publishing.

## 3. Test 1000 concurrent logins

For a near-simultaneous burst where 1000 users each log in once:

```powershell
k6 run .\login-1000-once.js
```

Useful overrides:

```powershell
$env:BASE_URL="http://localhost:8888/api/v1"
$env:USER_COUNT="100"
$env:VUS="100"
$env:USER_PREFIX="loadtest_debug_5"
$env:PASSWORD="Password123"
k6 run .\login-1000-once.js
```

For a sustained spike where 1000 virtual users keep logging in during the hold period:

```powershell
k6 run .\login-spike.js
```

This measures only `/identity/auth/token`.

## 4. Test frontend-like login flow

```powershell
k6 run .\login-myinfo-spike.js
```

This logs in, then calls `/identity/users/my-info` with the returned token.

## Notes

- Use registered users for realistic frontend flow, because registration creates profile data.
- The registration script uses the same API path as the buyer frontend: `/identity/users/registration`.
- `register-users.js` treats `USER_EXISTED` as acceptable, so you can rerun it without recreating the database.
- Login is CPU-heavy because BCrypt verifies passwords.
- If registration fails because profile-service or Kafka-related dependencies are down, fix the service stack first or test login-only with pre-seeded identity users.
- Watch service CPU/RAM, database connection pools, and gateway latency while the test is running.
