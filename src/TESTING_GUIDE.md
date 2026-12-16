# Oxyyra Chat — Phase 1 Testing Guide

## Extension account sign-in

1. Keep the dashboard running at `http://localhost:3000`.
2. Open `chrome://extensions`.
3. Reload the **Oxyyra Chat** unpacked extension.
4. Click the Oxyyra toolbar icon to open the side panel.
5. Sign in with the same email and password used on the dashboard.
6. Close and reopen the side panel. The session should remain signed in.
7. Select **Sign out** in the footer. Reply generation should become unavailable
   until the user signs in again.

The extension stores the Supabase session in Chrome extension storage. It uses
only the public Supabase project URL and publishable key.

## 1. Start the fake chat website

Open a PowerShell terminal in:

`D:\Developer\Oxyyra Chat App`

Run:

```powershell
npm.cmd run dev:fake-chat
```

Keep that terminal open. Then visit:

`http://localhost:5174`

## 2. Load the Chrome extension

1. Open Chrome.
2. Visit `chrome://extensions`.
3. Turn on **Developer mode** in the top-right corner.
4. Select **Load unpacked**.
5. Choose this folder:

   `D:\Developer\Oxyyra Chat App\apps\extension\.output\chrome-mv3`

6. Pin **Oxyyra Chat** from Chrome's extension menu if desired.
7. Return to `http://localhost:5174`.
8. Select the Oxyyra Chat extension icon. Its side panel should open.

## 3. Test the reply workflow

1. Select a conversation in the fake inbox.
2. Select **Simulate customer message**.
3. In Auto mode, wait briefly for three mock suggestions.
4. Select **Insert reply** under one suggestion.
5. Confirm the text appears in the fake chat reply box.
6. Confirm the message has not been sent.
7. Review the text and manually select **Send** only if you want to add it to
   the fake conversation.

## 4. Test the safety protections

### Conversation switching

1. Generate suggestions for one customer.
2. Switch to another customer before inserting.
3. Try to insert the old suggestion.
4. Oxyyra should block it and ask for a fresh suggestion.

### Duplicate rendering

1. Stay in one conversation without simulating a new message.
2. Interact with the page or switch browser focus.
3. Oxyyra should not repeatedly generate replies for the same customer message.

### Manual mode

1. Select **Manual** in the side panel.
2. Simulate a customer message.
3. Confirm Oxyyra waits for **Generate replies** instead of generating
   automatically.

### Pause

1. Pause monitoring.
2. Simulate a customer message.
3. Confirm no suggestions are generated until monitoring resumes.

## 5. View the dashboard

Open a second PowerShell terminal in the project folder and run:

```powershell
npm.cmd run dev:dashboard
```

Visit:

- Dashboard: `http://localhost:3000`
- Sign in design: `http://localhost:3000/login`
- Personality choice design: `http://localhost:3000/onboarding`

Authentication and saved dashboard data are intentionally simulated in Phase 1.
They will become functional when Supabase is added in Phase 2.

## After source changes

Rebuild the extension:

```powershell
npm.cmd run build --workspace @oxyyra/extension
```

Then return to `chrome://extensions` and select the reload icon on the Oxyyra
Chat extension card.
