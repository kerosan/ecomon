EcoFlow monitor

![screenshot](./docs/ecomon.png)

## Getting Started

First, run the development server:

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## How to Find Your EcoFlow User ID

To connect via Bluetooth without disrupting your official EcoFlow mobile app session, you need your numeric EcoFlow **User ID**.

### Option 1: From Browser Cookies (Recommended & Safe)
You don't need to share your password with any third-party tools:

1. Log in to your account on the official [EcoFlow website](https://ecoflow.com).
2. Open Browser DevTools (`F12` or `Ctrl + Shift + I` / `Cmd + Option + I`).
3. Go to the **Application** tab (Chrome/Edge) or **Storage** tab (Firefox).
4. Expand **Cookies** in the left sidebar and select `https://ecoflow.com`.
5. Look for the cookie named **`ef_uid`** — its numeric **Value** is your User ID.
### Option 2: Direct API Request via `curl`
Alternatively, you can fetch your User ID directly from the official EcoFlow API using your terminal:

```bash
curl -X POST "https://api-e.ecoflow.com/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "YOUR_EMAIL", "password": "YOUR_PASSWORD", "scene": "IOT_APP", "userType": "ECOFLOW"}'
```
*(Use `https://api.ecoflow.com/auth/login` instead of `https://api-e.ecoflow.com/auth/login` if your account is registered in the US/Global region).*  
Find `"userId"` inside the `data.user` object in the JSON response.