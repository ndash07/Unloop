# Work on Unloop from VS Code on your Mac

## Clone Unloop once

1. Open the Unloop repository on GitHub. Choose **Code → Local → HTTPS** and copy the clone URL.
2. Open VS Code, press **⌘⇧P**, and run **Git: Clone**. Paste the URL and press Return. When prompted, sign in with the GitHub account that has access to Unloop.
3. Select a parent folder on your Mac, such as `Documents/Projects`. When cloning finishes, select **Open**. The new project folder includes the commit history and a remote named `origin` that points to GitHub.

If you already edited an older ZIP copy, clone into a fresh folder and copy your edited source files into it. Review those edits in Source Control before committing them.

## Run the dashboard

Use Node.js 24 and npm. In VS Code, choose **Terminal → New Terminal** and run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open [the dashboard](http://127.0.0.1:5173/). Sample mode runs immediately. Press **Control+C** in the terminal to stop the server.

When you have a Supabase project, run `cp .env.example .env.local` once. Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` with that project's URL and publishable key. Git ignores `.env.local`. Apply the migration, configure Auth redirects and restart the server as described in [Supabase setup](supabase/README.md).

## Push future edits

1. At the start of a shared work session, open **Source Control** and use **… → Pull** to bring in changes from GitHub.
2. Edit and save your files. Select each file under **Changes** to review its diff. Click **+** next to each file you want to include.
3. In the message box, summarize the change and select **Commit**. This records the staged edits on your Mac.
4. Select **… → Push** to upload the commit. You can also select **Sync Changes** to pull incoming commits first and then push yours. If a conflict appears, resolve it in VS Code before pushing.
5. Refresh the same branch on GitHub and check that its latest commit shows your message.

For more on these commands, see [VS Code's guide to repositories and remotes](https://code.visualstudio.com/docs/sourcecontrol/repos-remotes) and [its guide to staging and committing](https://code.visualstudio.com/docs/sourcecontrol/staging-commits).
