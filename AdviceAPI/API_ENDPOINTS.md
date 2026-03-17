# Advice API - Postman / Thunder Client Guide

**Base URL:** `http://localhost:1456`

---

## Step 0: Login (Get JWT Token)

You must do this first. All other endpoints need the token.

| Field | Value |
|-------|-------|
| **Method** | POST |
| **URL** | `http://localhost:1456/login` |
| **Headers** | `Content-Type: application/json` |
| **Body** | raw → JSON |

**Body:**
```json
{
  "username": "emmanuel.ogwang",
  "password": "your_password"
}
```

**Response:** Copy the `token` value. You will use it in the `Authorization` header for all steps below.

---

## Step 1: Search Advice by ID

| Field | Value |
|-------|-------|
| **Method** | GET |
| **URL** | `http://localhost:1456/advice/5` |
| **Headers** | `Authorization: Bearer <paste_your_token_here>` |

Replace `5` with any advice ID (1–20 in the starter DB).

---

## Step 2: Search Advice by Keyword

| Field | Value |
|-------|-------|
| **Method** | GET |
| **URL** | `http://localhost:1456/advice/search?keyword=code` |
| **Headers** | `Authorization: Bearer <paste_your_token_here>` |

Change `keyword=code` to any word (e.g. `keyword=learn`, `keyword=consistency`).

---

## Step 3: Create New Advice

| Field | Value |
|-------|-------|
| **Method** | POST |
| **URL** | `http://localhost:1456/advice` |
| **Headers** | `Authorization: Bearer <paste_your_token_here>`<br>`Content-Type: application/json` |
| **Body** | raw → JSON |

**Body:**
```json
{
  "advice_description": "Your new advice text here"
}
```

**Note:** Save the `id` from the response if you want to update or delete this advice later.

---

## Step 4: Update an Advice

| Field | Value |
|-------|-------|
| **Method** | PUT |
| **URL** | `http://localhost:1456/advice/5` |
| **Headers** | `Authorization: Bearer <paste_your_token_here>`<br>`Content-Type: application/json` |
| **Body** | raw → JSON |

**Body:**
```json
{
  "advice_description": "Updated advice text"
}
```

Replace `5` with the ID of the advice you want to update.

---

## Step 5: Delete an Advice

| Field | Value |
|-------|-------|
| **Method** | DELETE |
| **URL** | `http://localhost:1456/advice/5` |
| **Headers** | `Authorization: Bearer <paste_your_token_here>` |

Replace `5` with the ID of the advice you want to delete.

---

## Postman Setup

1. **Authorization header:** For each request (except Login), go to **Headers** → Add:
   - Key: `Authorization`
   - Value: `Bearer <your_token>`

2. **Environment variable (optional):** Create a variable `token` and set it from the login response. Then use `Bearer {{token}}` in the Authorization header.

3. **Order to run:** Step 0 → Step 1 → Step 2 → Step 3 → Step 4 → Step 5

---

## Thunder Client Setup (VS Code)

1. Install the **Thunder Client** extension.
2. Open Thunder Client from the sidebar.
3. Create a new request for each step above.
4. For Authorization: In the request, open the **Auth** tab → choose **Bearer** → paste your token.
5. For JSON body: Open the **Body** tab → choose **JSON** → paste the JSON.
6. **Order to run:** Step 0 → Step 1 → Step 2 → Step 3 → Step 4 → Step 5

---

## Quick Reference

| Step | Method | Endpoint |
|------|--------|----------|
| 0 | POST | `/login` |
| 1 | GET | `/advice/:id` |
| 2 | GET | `/advice/search?keyword=xxx` |
| 3 | POST | `/advice` |
| 4 | PUT | `/advice/:id` |
| 5 | DELETE | `/advice/:id` |
