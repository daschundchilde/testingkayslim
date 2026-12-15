# dcbot — Personal Discord Server Structure Reset Bot

A Node.js (`discord.js` v14) Discord bot designed to reset **your own** Discord server's channels and categories back to a clean `#general` channel with a single `!nuke` command.

> **Warning:** `!nuke` runs **immediately with no confirmation prompt** and permanently deletes all deletable channels, categories, and their message history. Always test on a brand-new throwaway server first.

---

## Built-in Safety Protections

Even without a confirmation prompt, the bot enforces strict safety locks:

- **Owner-Only Lock (`OWNER_USER_ID` + `guild.ownerId`):** Only you—and only in servers where you are the actual Discord server owner—can run `!nuke`.
- **Optional Single-Server Lock (`ALLOWED_GUILD_ID`):** Leave blank to automatically detect whichever server you add the bot to and own, or set a specific Server ID if you want `!nuke` locked to just one server.
- **Overlap Protection (`ResetLock`):** Prevents duplicate resets from colliding if `!nuke` is sent twice in a row.
- **Graceful Protected-Channel Handling:** On Community servers, Discord prevents deleting required system channels (such as Rules or Community Updates). The bot skips those cleanly and reports them in `#general` instead of crashing.

---

## Commands

The default prefix is `!` (changeable via `COMMAND_PREFIX` in `.env`).

| Command | Who Can Run It | Description |
| --- | --- | --- |
| `!ping` | Anyone in the server | Checks that the bot is online and reading messages. Replies with `Pong! Bot is online and reading messages.` |
| `!help` | Anyone in the server | Displays the list of available commands in chat. |
| `!nuke` | **Configured server owner only** (auto-detects your server, or locked to `ALLOWED_GUILD_ID` if set) | **Immediate action.** Deletes all deletable text/voice/forum/stage channels first, then deletes categories, then creates a fresh `#general` channel with a reset summary report. |

---

## How to Set Up and Run

### Prerequisites

- **Node.js** (v18 or newer)
- A Discord account and a **throwaway test server** you own

---

### Step 1: Create & Configure a Bot in the Discord Developer Portal

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application** (give it any name).
2. Click **Bot** in the left sidebar.
3. Under **Token**, click **Reset Token**, confirm if prompted, and copy your bot token.
   - Keep this token secret—never share it or commit `.env` to Git.
4. Under **Authorization Flow**, turn **Public Bot** **OFF** so nobody else can invite your bot to other servers.
5. Scroll down to **Privileged Gateway Intents** and turn **Message Content Intent** **ON**.
   - Without this toggle, Discord hides message text and prefix commands (`!ping`, `!nuke`) will not respond.
6. Click **Save Changes** at the bottom of the page.

---

### Step 2: Invite the Bot to Your Test Server

1. In the Developer Portal, click **OAuth2** → scroll to **OAuth2 URL Generator**.
2. Under **Scopes**, check **`bot`**.
3. Under **Bot Permissions**, choose one of the following:
   - **Public channels only:** `View Channels`, `Send Messages`, `Read Message History`, and `Manage Channels`.
   - **All channels (including private `🔒` channels):** check **`Administrator`** (required so Discord allows the bot to see and delete private channels).
4. *(If an **Integration Type** dropdown is shown, keep it on **Guild Install**.)*
5. Scroll to the bottom, copy the **Generated URL**, open it in your browser, select your **test server**, and click **Authorize**.

---

### Step 3: Get Your User ID

1. In Discord, open **User Settings** (gear icon) → **Advanced** → turn **Developer Mode** **ON**.
2. Right-click your own username → **Copy User ID**.
3. *(Optional)* If you want to lock the bot to only one server, also right-click your test server's icon → **Copy Server ID**. Otherwise, you can skip this—the bot automatically detects whatever server you add it to and own.

---

### Step 4: Clone the Repository & Configure `.env`

Clone the repository and enter the project folder:

```bash
git clone https://github.com/daschundchilde/testingkayslim.git
cd testingkayslim
cp .env.example .env
```

Open `.env` in any text editor and replace the placeholders with your own values:

```dotenv
DISCORD_TOKEN=paste_your_bot_token_here
OWNER_USER_ID=paste_your_user_id_here
ALLOWED_GUILD_ID=
COMMAND_PREFIX=!
```

*(Leave `ALLOWED_GUILD_ID=` blank for auto-detect, or paste a Server ID to restrict `!nuke` to that single server. `.env` is listed in `.gitignore` so your token stays local.)*

---

### Step 5: Install Dependencies & Start the Bot

Inside the project folder, run:

```bash
# Install dependencies (only needed once)
npm install

# Run automated unit tests (optional verification)
npm test

# Start the bot
npm start
```

When running properly, your terminal will print:

```text
Logged in as YourBotName#0000
Server lock: Auto-detect (any server owned by OWNER_USER_ID)
Prefix: !
```

Press `Ctrl + C` in the terminal whenever you want to stop the bot.

---

### Step 6: Test It on Your Throwaway Server

1. Type `!ping` in any channel → the bot should reply `Pong! Bot is online and reading messages.`
2. Type `!help` → the bot should list all commands.
3. Type `!nuke` → the bot immediately deletes the deletable channels and categories, then creates a fresh `#general` channel containing the reset summary.

---

## Troubleshooting

- **Bot appears online, but ignores `!ping` and `!nuke`:**
  Go to the Discord Developer Portal → **Bot** → **Privileged Gateway Intents** → make sure **Message Content Intent** is **ON** and click **Save Changes**, then restart the bot (`Ctrl + C`, then `npm start`).
- **Bot replies `I need the Manage Channels permission to reset channels.`:**
  Make sure the bot's role in **Server Settings → Roles** has **Manage Channels** enabled (or re-invite it using the Step 2 permissions).
- **Bot prints `Configuration error: Missing DISCORD_TOKEN in .env`:**
  Make sure you created `.env` (not just `.env.example`) in the project root and replaced the placeholder text.
- **Private (`🔒`) channels were not deleted during `!nuke`:**
  Grant the bot's role **Administrator** under **Server Settings → Roles** so Discord allows it to view and delete private channels.
- **Community channels (e.g., `#rules`, `#moderator-only`) were skipped:**
  Discord blocks all bots from deleting active Community system channels. Disable Community under **Server Settings → Community → Overview** first if you want those removed too.
