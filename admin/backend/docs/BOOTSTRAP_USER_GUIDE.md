# Bootstrap: First-Time System Setup Guide

This guide explains how to run the one-time setup (bootstrap) that prepares the sGHS admin platform for use. It is written for anyone on the team who needs to perform or understand this step.

---

## What is bootstrap?

Bootstrap is the **first-time initialization** of the admin platform. It runs only once on a new or empty database. It:

- Creates the Super Administrator role and all permissions
- Creates the first admin user (invited by email)
- Loads default blockchain settings, supported banks, payment accounts, and KYC tier limits
- Creates one burn wallet (vault) record per chain from REDEMPTION_VAULT_ADDRESS and cleanup settings

After bootstrap, the platform is ready for the first admin to log in and manage the system. Bootstrap cannot be run again on the same database.

---

## When to use it

- You have just deployed the admin backend with a **new or empty database**
- You need to bring the system to a state where an admin can log in for the first time

Do **not** run bootstrap if the system has already been initialized (you will get an error and the endpoint is disabled).

---

## What you need before running bootstrap

### 1. Environment variables

Someone with access to the server or deployment config must set these in the `.env` file (or equivalent) **before** bootstrap:

| Variable | Purpose |
|----------|--------|
| `SUPER_PASSWORD` | Secret password used only to run bootstrap. Must be at least 8 characters. Keep it safe and do not share. |
| `SUPER_ADMIN_EMAIL` | Email address of the person who will be the first Super Administrator. They will receive an invite link to set their password and sign in. |
| `SUPER_ADMIN_FIRST_NAME` | (Optional) First name for the super admin account. |
| `SUPER_ADMIN_LAST_NAME` | (Optional) Last name for the super admin account. |
| `BOOTSTRAP_DEFAULT_CHAIN` | (Optional) Default blockchain chain ID, e.g. `8453` for Base. If not set, a default is used. |
| `SGHS_CONTRACT_ADDRESS` | (Optional) sGHS token contract address. Can be updated later in Platform Settings. |
| `RESEND_API_KEY` | Required for sending the invite email to the super admin. |
| `MAIL_FROM` | Sender name and email for system emails, e.g. `sGHS <noreply@yourdomain.com>`. |
| `FRONTEND_URL` | Base URL of the admin frontend (used in email links), e.g. `https://app.yourdomain.com`. |

If `SUPER_PASSWORD` or `SUPER_ADMIN_EMAIL` is missing, the backend will not start correctly. The rest can often be set to placeholders and updated later.

### 2. Optional: data files

The backend ships with default data for chains, banks, and payment accounts. If you want to **customize** what is loaded at bootstrap, a developer can edit the JSON files in:

`admin/backend/src/bootstrap/data/`

- `chains.json` – Blockchains (e.g. Base, BSC)
- `supported-banks.json` – Banks offered for deposit/redemption
- `payment-accounts.json` – Payment accounts (e.g. bank transfer, mobile money)

Burn wallets (vault): One burn wallet per chain is created from the **REDEMPTION_VAULT_ADDRESS** (or **MAIN_VAULT_ADDRESS**) environment variable—the same vault address where the client sweeps redemption funds. Set **BURN_WALLET_PRIVATE_KEY_{CHAIN_ID}** to the vault’s private key for each chain so the admin can burn from the vault.

If the data files are missing or empty where applicable, the system uses built-in defaults. Do not put real account numbers or private keys in version control; add those after bootstrap via the admin UI or secure config.

---

## How to run bootstrap

1. Ensure the admin backend is running and the database is empty (or intended for first-time setup).
2. Call the bootstrap endpoint with the **super password** that matches `SUPER_PASSWORD` in `.env`.

**Endpoint:** `POST /bootstrap/start-system`

**Request body (JSON):**

```json
{
  "superPassword": "the-same-value-as-SUPER_PASSWORD-in-env"
}
```

**Example with curl (replace the URL and password):**

```bash
curl -X POST https://your-admin-api.com/bootstrap/start-system \
  -H "Content-Type: application/json" \
  -d '{"superPassword":"your-bootstrap-secret-password"}'
```

**Example with a REST client (e.g. Postman):**

- Method: POST  
- URL: `https://your-admin-api.com/bootstrap/start-system`  
- Headers: `Content-Type: application/json`  
- Body (raw JSON): `{"superPassword":"your-bootstrap-secret-password"}`  

The super password must be at least 8 characters and must exactly match `SUPER_PASSWORD` in the environment.

---

## What happens when bootstrap succeeds

- The response will indicate success and include the super admin email.
- The first Super Administrator is created and an **invite email** is sent to `SUPER_ADMIN_EMAIL`. That person must use the link in the email to set their password and log in.
- The system is then considered initialized. The bootstrap endpoint will no longer accept requests (it returns an error if you try again).

---

## Checking whether the system is already initialized

**Endpoint:** `GET /bootstrap/status`

This returns whether the system has already been bootstrapped. Use it to avoid running bootstrap twice. No password or authentication is required for this call.

---

## Security and limits

- **Super password:** Set a strong, unique value for `SUPER_PASSWORD`, store it securely, and use it only when running bootstrap. Do not commit it to code or share it unnecessarily.
- **Rate limiting:** After several failed bootstrap attempts (wrong password) from the same IP, the endpoint is temporarily blocked (about 1 hour) to prevent brute force.
- **One-time only:** Once bootstrap has run successfully, the endpoint is disabled for that database. There is no “reset bootstrap” via this API.

---

## After bootstrap

1. The person with `SUPER_ADMIN_EMAIL` checks their inbox and clicks the invite link.
2. They set their password and log in to the admin frontend.
3. They can then manage roles, staff, platform settings, banks, payment accounts, and other configuration as needed.
4. Optional: Update blockchain settings, contract address, and vault (burn wallet) address/keys in env or via admin when moving from placeholders to production values.

---

## Summary

| Step | Action |
|------|--------|
| 1 | Set `SUPER_PASSWORD`, `SUPER_ADMIN_EMAIL`, and mail-related env vars in `.env`. |
| 2 | (Optional) Customize `bootstrap/data/*.json` if you need custom chains, banks, or payment accounts. |
| 3 | Start the admin backend and ensure the database is empty or intended for first-time setup. |
| 4 | Call `POST /bootstrap/start-system` with `{"superPassword":"<value of SUPER_PASSWORD>"}`. |
| 5 | Super admin receives invite email and completes signup; they can then log in and manage the platform. |

If you need help with environment variables or the API call, ask your technical lead or the team that maintains the admin backend.
