# mosADD changelog

Every mosADD release that reached production, newest first: the website and web app (**Web**), the server (**Server**) and the apps you install — Windows, Android, macOS, PWA (**Apps**).

Live page: https://mosadd.com/changelog · JSON: https://mosadd.com/changelog.json

<!-- Generated from apps/web/src/data/changelog.ts by scripts/changelog-lustra.mjs. Do not edit by hand. -->

## 2026-12-26 — Web

**Truthful words about recording and encryption, invitations to private channels for everyone, and no false “identity missing” warning.**

- Settings and help now describe recording, voice-to-text and call encryption the way the app works: calls are not turned into text, and a one-to-one call is end-to-end encrypted once both devices agree on a key, as the badge during the call shows.
- Opening voice no longer flashes a false “identity missing” warning while your account is still loading, and opening a push-to-talk notification plays the recording much sooner.
- People can now be invited to private encrypted channels even if they have never created a channel themselves.
- When you call someone who doesn't pick up, your history says “No answer” right away instead of “Missed”, and the desktop app tells you about messages that arrived while your computer was asleep or offline.
- The device notice at the bottom no longer covers the message box, double-clicking a message with the mouse selects a word instead of starting a reply, and the download buttons on the changelog page work again.

`7144e4845` · https://mosadd.com/changelog#2026-12-26

## 2026-12-25 — Web

**Chats open without a false “No messages yet”, mail drafts keep their files, and limits are explained in plain words.**

- Opening a conversation no longer flashes “No messages yet” for a moment before the messages load.
- Mail: a draft keeps its attached files, deleting a draft has Undo, Read and Unread in the reader cover the whole thread, Pin, Archive and Snooze tell you when a change could not be saved, and the formatting buttons work from the keyboard.
- The full card swipe, including Pin, works for everyone, and so do robots, choosing your sender address in mail and keeping device data for 90 days. When mail, call minutes or memory hit a limit, the app says plainly what happened instead of offering a plan.
- The memory section is called M0M. The website shows the right .m0s.app addresses, says that a server from us is not available yet, and the download page shows the SHA-256 checksum of the Android app.

Released 18:07 UTC · `c5a0f33c4` · https://mosadd.com/changelog#2026-12-25-1807

## 2026-12-25 — Web

**Hanging up while a call connects really ends it, both drawers open from the right, and menus use plain words.**

- Hanging up while a call is still connecting now ends it right away and turns your microphone off, and there is an END button while it connects.
- Both side drawers now open from the right edge, on phones and on computers.
- Menus use plain words: “Agent status”, “Agent is online”, “Read agent messages aloud”, “Mute this contact”.
- In a one-to-one chat, push-to-talk lets one person talk at a time again, and in the browser on Windows pressing the key pauses a voice message that is playing. A channel invitation shows up even while a conversation is open, and after a call between two people the app no longer sends its recording to our server.
- A mail draft opened from Drafts keeps its hidden (BCC) recipients, and Delete, Spam and Restore in a mail's menu work like the toolbar, with Undo after Delete. The “Can't reach mosADD” bar no longer flickers or stays up over a working app.

Released 16:04 UTC · `f3d459d99` · https://mosadd.com/changelog#2026-12-25-1604

## 2026-12-25 — Server

**Our server no longer accepts recordings of 1:1 calls.**

- When a recorded 1:1 call ended, the app sent the recording to our server to turn it into text. The call itself was end-to-end encrypted, but that copy wasn't. Our server now refuses it, so it's never turned into text or saved there.
- The app still tries to send it until its next update, which stops that too. Voice notes and push-to-talk work as before.

Released 09:04 UTC · `d4d66719a` · https://mosadd.com/changelog#2026-12-25-0904

## 2026-12-25 — Server

**Behind the scenes: our server can now confirm top-ups, while topping up stays closed.**

- The part of our server that confirms a top-up payment is now in place. Topping up itself stays closed, so nothing changes for you yet.
- When topping up opens, the payment page will bring you back to Billing in the app.

Released 06:24 UTC · `d7d044317` · https://mosadd.com/changelog#2026-12-25-0624

## 2026-12-25 — Web · Server

**Faster push-to-talk on Windows, channel invitations that show up on their own, and a notification question your browser actually shows.**

- Push-to-talk recording starts when you press, without waiting for the server. On Windows computers it no longer waits for the speakers to wake up either, so less of your first word gets lost.
- On Windows computers, sound playing from your speakers may be heard in a push-to-talk recording. With headphones it isn't.
- When someone invites you to a channel, the invitation now shows up on its own, without refreshing the page. New mail in a contact's mail tab does too.
- Chat and contact panels opened from an invitation card now show the right person. The mTXT tab no longer says “No messages yet” above a conversation that so far has only voice messages.
- On iPhone and in Firefox, the question about allowing notifications now appears when you tap, so the browser actually shows it. A device that was never really asked gets the question once more.

Released 04:32 UTC · `e3ce708d5` · https://mosadd.com/changelog#2026-12-25-0432

## 2026-12-25 — Server

**Message notifications now wait up to a day for a phone or browser that was offline.**

- In the browser and on iPhone, a notification for a message, mail or channel post used to expire after one minute if your device had no connection. It now waits up to a day and arrives when you're back online. Several missed messages still show as one notification.
- Calls and push-to-talk wake-ups still expire after one minute, so you're never rung for a call that's already over.

Released 03:15 UTC · `ea90e616c` · https://mosadd.com/changelog#2026-12-25-0315

## 2026-12-25 — Web

**Push-to-talk records from the moment you press, and “Tap to accept” accepts.**

- Push-to-talk starts recording when you press the key, without waiting for our server's answer, so less of your first word gets lost. How much depends on your device: in our tests on a Windows laptop it was about a tenth of a second plugged in, and about half a second on battery.
- “Tap to accept” on an invitation card now accepts the invitation and opens the conversation. Before, it only opened a window, and your reply wouldn't send.
- An incoming call shows the caller's name, if they've set one, instead of their email address.
- A voice message waiting for a connection survives closing the app and stays encrypted on your device until it's sent. Signing out without a connection now ends the session on that device.

Released 01:47 UTC · `f8dd5c86b` · https://mosadd.com/changelog#2026-12-25-0147

## 2026-12-25 — Server

**Calls, declines and “typing…” signals get through from the browser.**

- When you call someone from the browser, the ring signal now reaches their open mosADD directly. Since 24 October the browser had been blocked from sending it, because our server didn't give it permission, so only a push notification could announce the call.
- Declining a call in the browser now sends its signal to the caller, and so does the “typing…” line on a conversation's card.
- When someone talks to you with push-to-talk, the live signal reaches your open mosADD even if that conversation is closed.

Released 01:04 UTC · `0bc84a493` · https://mosadd.com/changelog#2026-12-25-0104

## 2026-12-24 — Server

**Family servers: calls that connect directly, recordings that survive a lost connection, and far fewer places your server connects to.**

- Voice and video calls on your family server now use the direct route whenever your network allows it, and the caller hears the other person after they answer. If you sign in with your fingerprint, calls run over the regular encrypted connection, not end-to-end, and the call screen says so.
- If a call between two people is recorded, its audio is not sent to your family server.
- A voice message waiting for a connection survives closing the app. It stays encrypted on your device until it's sent, and it's sent once.
- Apart from its own updates, your server now reaches the internet only for its certificate, notifications, mail, calls and, if you turn them on, error reports. If it can't send mail to the outside world, its mail check now says so and tells you what to set.
- Your family server installs this security update on its own within about 7 hours, even if you chose to be asked before new features. The app is unavailable for a short time while it installs. If the new version can't send a test message on your server, the server goes back to the previous version by itself.

Released 18:59 UTC · `a26bc018e` · https://mosadd.com/changelog#2026-12-24-1859

## 2026-12-24 — Web · Apps

**The website and the apps: 1 fix.**

- Windows and macOS app: 1 fixed, 1 changed.
- Website pages: 1 changed.
- Website files: 1 changed.
- Web app: 1 changed.
- Shipped as 3 changes to the website and the apps; newest commit e28e42d34.

Released 18:07 UTC · `e28e42d34` · https://mosadd.com/changelog#2026-12-24-1807

## 2026-12-24 — Desktop 0.2.66 — Apps

**Desktop app 0.2.66: the app tells you when an update is ready.**

- From this version on, the desktop app tells you when an update is ready even if it has been running for days, and one click restarts it into the new version.
- When there is no connection, the desktop app now opens an up-to-date copy of mosADD instead of an older one.
- The mADD window on your computer stops checking in the background while it is hidden.
- Installed desktop apps download 0.2.66 by themselves. This time, choose Quit in the tray menu to install it: closing the window only hides the app.

Released 17:53 UTC · `784c73310` · https://mosadd.com/changelog#v0.2.66

## 2026-12-24 — Server

**Incoming email is not lost when it can't be saved right away.**

- If an incoming email can't be saved right away, the sending server is asked to try again, so the message isn't lost.
- If the same email is then delivered again after it was saved, it still shows up only once.

Released 17:20 UTC · `915f0a372` · https://mosadd.com/changelog#2026-12-24-1720

## 2026-12-24 — Web

**Calls that recover, recordings that keep your last word, and menus that do what they say.**

- Calls recover more reliably after you leave and come back, and a new version of the app no longer interrupts a call in progress.
- Voice messages and push-to-talk no longer cut off the end of your last word, and push-to-talk now tells you when nothing was recorded.
- Menu actions now do what they say: Unblock really unblocks, muting a channel silences it everywhere, and forwarding to a channel arrives there. If a change can't be saved, mosADD tells you and puts things back.
- In a conversation, the gallery button now lets you pick videos as well as photos.
- If an edit in a channel fails, the message goes back to its original text.

Released 17:09 UTC · `07f59510d` · https://mosadd.com/changelog#2026-12-24-1709

## 2026-12-24 — Server

**Setting up your own server: it shows as live only once it answers from the internet.**

- Your own server shows as live only once it answers from the internet; until then the setup screen says what to set.
- If your provider account already has a server with this name from an earlier setup, we order nothing and tell you which one, so you don't pay twice.

Released 09:30 UTC · `254823437` · https://mosadd.com/changelog#2026-12-24-0930

## 2026-12-24 — Server

**Stricter checks on connector addresses.**

- We check a connector's address more strictly every time it is used.
- Nothing changes in how the app looks.

Released 09:12 UTC · `f711e2f16` · https://mosadd.com/changelog#2026-12-24-0912

## 2026-12-24 — Web

**The caller hears you after you answer, and calls after fingerprint sign-in have sound again.**

- In calls between two people, the caller now hears the other person after they answer. Before, the caller often heard nothing.
- If you sign in with your fingerprint or approve a new device from your phone, voice calls have sound again. They run over the regular encrypted connection, not end-to-end, and the call screen says so. Sign in with your passphrase or 12 words to get end-to-end encryption back.
- Diagnostics don't include what's on your screen.
- If the page reloads or an order fails, Deploy keeps your app's name and lets you try again without ordering a second server.

Released 05:20 UTC · `4e20e4c14` · https://mosadd.com/changelog#2026-12-24-0520

## 2026-12-24 — Server

**Setting up your own server: Deploy only uses servers it ordered for your app.**

- Deploy never takes over a server it didn't order for this app. If your provider account already has one with the same name, it orders nothing and tells you.
- A name that never got a server frees up after 24 hours.
- If you enter the address of one of our own servers by mistake, Deploy says so in plain words.

Released 04:46 UTC · `6aa75cf9e` · https://mosadd.com/changelog#2026-12-24-0446

## 2026-12-24 — Server

**Setting up your own server: a second press of Deploy no longer orders a second server.**

- If your connection drops while your server is being ordered, press Deploy again on the same page. It continues the same setup. Before, it said the name was taken.
- Before ordering, we check your provider account for a server left from an earlier try with the same name, and use it. If we can't check, we order nothing.
- If the web address for your server can't be set up, the log says so in plain words and tells you where to write.
- If you close the page while your server is being set up, it still finishes and gets its web address.
- If your provider account has no credit, the log says so in plain words.

Released 04:25 UTC · `6ec43fd1b` · https://mosadd.com/changelog#2026-12-24-0425

## 2026-12-24 — Server

**A small security update for family servers.**

- Stricter checks on decision links.
- Your family server installs this update on its own within about 6 hours, even if you chose to be asked before new features.
- Nothing changes in how the app looks or works.

Released 03:23 UTC · `7c1b01c96` · https://mosadd.com/changelog#2026-12-24-0323

## 2026-12-24 — Web

**Opening a chat from a notification now shows you what is new.**

- Messages count as read only after you have seen them on screen. Before, opening the chat was enough.
- Only new messages are highlighted, including the ones that arrived while the chat was open in the background.
- A message sent just before you leave a chat no longer appears twice when you come back.
- If a message can't be sent, it no longer looks sent, and your text goes back into that chat's message box.
- Older messages you have loaded stay in place when the chat refreshes.

Released 03:02 UTC · `3aaf1642a` · https://mosadd.com/changelog#2026-12-24-0302

## 2026-12-24 — Web · Server

**Signing in on a new device and setting up your own server now tell you in plain words what went wrong.**

- Your 12 recovery words now work with capital letters, extra spaces or the numbers from your list. If the connection drops, the app says so. Before, it could tell you to make a new account.
- When signing in fails, you now see why: this device doesn't have your account yet, the number has a typo, or the passphrase is wrong. A button takes you straight to recovery when that is the way in.
- Type a wrong server address, or one from your home network, and the setup page says so before you press DEPLOY.
- If we can't check whether a server name is free, or your connection drops, the setup page says that. Before, every name could look taken.
- Stricter checks on decision links.

Released 03:00 UTC · `0305aa7e0` · https://mosadd.com/changelog#2026-12-24-0300

## 2026-12-24 — Web · Server

**Coming in the next family-server update: your server connects to far fewer places on the internet.**

- Apart from its own updates, a family server will reach the internet only for its certificate, notifications, mail, calls and, if you turn them on, error reports. Everything else is blocked.
- The code it runs on ships inside the package, so it no longer downloads it from other companies when it starts.
- On your own server you will be able to turn update checks off completely.
- Calls and push-to-talk can travel through your private network, such as Tailscale. This stays off until you turn it on.

Released 00:53 UTC · `71ca70cc7` · https://mosadd.com/changelog#2026-12-24-0053

## 2026-12-24 — Desktop 0.2.65 — Apps

**Desktop app 0.2.65: reinstalling keeps you signed in.**

- Reinstalling the desktop app keeps you signed in, with your keys and conversations in place.
- Uninstalling on Windows now asks before deleting your data. If you say no, everything stays for the next install.
- Opening the desktop app from the tray no longer flashes a white window.
- Installed desktop apps update to 0.2.65 by themselves, and the Windows download on mosadd.com is 0.2.65.

Released 00:12 UTC · `1e8b60836` · https://mosadd.com/changelog#v0.2.65

## 2026-12-23 — Web · Server

**mADD now answers on every account.**

- Write to mADD in a direct message and it writes back. Until now it answered only on a few accounts.
- Every account gets a small free allowance each day. After that mADD uses your balance, up to a daily limit.
- Conversations with mADD are not end-to-end encrypted, because mADD has to read them to answer.
- The app now tells you more plainly what is private: calls and chats between two people are end-to-end encrypted, while our server can read open channels.

Released 22:09 UTC · `8365be4f6` · https://mosadd.com/changelog#2026-12-23-2209

## 2026-12-23 — Web · Server

**Talk to mADD with push-to-talk and hear the answer sooner.**

- mADD now works out your words while you are still talking, at every short pause, so there is less to wait for when you let go of the button.
- In an ordinary conversation mADD starts speaking as soon as its first sentence is ready, instead of waiting for the whole answer.
- While mADD is speaking it holds the channel, so you can see who is talking.
- Topping up in VAULT no longer offers test payment methods that would not add to your balance.
- In the deploy wizard on a phone, the hint in the server address field is no longer cut off.

Released 22:05 UTC · `51fe1ef4b` · https://mosadd.com/changelog#2026-12-23-2205

## 2026-12-23 — Server

**Family servers stop sending error reports to us, and setup works with a firewall turned on.**

- Until now, when something failed on a family server, it could send a technical report to our account at Sentry in the USA. The report could include the error text and an internal user ID. This update turns that off.
- Setup no longer stops at the Docker step on a new Ubuntu server that has its firewall turned on.
- If a download breaks off during setup, setup tries again by itself, up to three times.
- If setup does stop, the message now names the command that failed.
- Already running a family server? The update installs on its own within about 6 hours.

Released 21:43 UTC · `cf0505a7d` · https://mosadd.com/changelog#2026-12-23-2143

## 2026-12-23 — Web · Server

**Start online without a server of your own, or give your family server an address at m0s.app.**

- No server of your own? The deploy wizard now starts with "Online, no server": pick a name, use mosADD right away, and set up your own server whenever you like.
- New family servers now get their address at <name>.m0s.app, and the server IPv4 field says where to find the address.
- If you add a key, a device or a pairing where you didn't sign in with your passphrase, the message now says which device to use instead.
- In mAYL, letters between mosadd.com, m0id.com and m0.ink addresses carry the same storage label as other letters inside mosADD. An m0id written with @m0.ink is recognised too.
- In the deploy wizard, a home box behind a router is now clearly marked as coming soon, so you no longer pick an option that can't finish yet.

Released 19:29 UTC · `85b48ee35` · https://mosadd.com/changelog#2026-12-23-1929

## 2026-12-23 — Web · Server · Apps

**Sign in with your fingerprint, and protect an existing account with 12 recovery words.**

- Already have an account without a passphrase? Open VAULT, then Security, to set one and get 12 recovery words. Keep the words somewhere safe: they let you back in if you forget the passphrase.
- Add your device in the same place, and next time sign in with your fingerprint, face or Windows Hello. There's nothing to remember.
- Android app 2.1.9 brings fingerprint sign-in to your phone. It installs over the one you have.

Released 18:30 UTC · `ba4c534de` · https://mosadd.com/changelog#2026-12-23-1830

## 2026-12-23 — Server

**Your own family server: the install page opens again, and the app wears your family's colour and mark.**

- The page that helps your family install the app opens again. It used to end with "Server error." on every family server.
- In browsers that support it, the install page has one button that installs the app.
- The colour you picked for your server is now used inside the app instead of mosADD green, a little lighter or darker where that makes it easier to read.
- Your mark sits in the top bar and on the loading screen, with the name beside it on wider screens. On iPhone, the start screens show your brand too.

Released 17:41 UTC · `6a1622215` · https://mosadd.com/changelog#2026-12-23-1741

## 2026-12-23 — Web · Server · Apps

**Signing out now affects only the device you are using.**

- Signing out, or typing the wrong PIN five times, closes mosADD on that device only. Your other devices stay signed in.
- Entering a code from your authenticator app no longer signs out your other devices, and your vault passphrase is now better protected on your device.
- There's a new Android app, 2.1.8. Update it from the download page, and it installs over the one you have.
- You can try our new layout early: open mosadd.com/dashboard?rama=1 for two drawers beside your conversation and one bar at the bottom. Open it with ?rama=0 to go back. It stays off until you turn it on.
- In the deploy wizard, the example app name now fits on a phone, and the Letters field shows the same initial as the preview instead of an empty box.

Released 16:45 UTC · `e1bedb29c` · https://mosadd.com/changelog#2026-12-23-1645

## 2026-12-23 — Server · Web

**mADD answers push to talk out loud, right after you let go.**

- Hold push to talk in your conversation with mADD, say what you need and let go: mADD answers by voice. Until now the answer came as text, about half a minute later.
- Press the button again while mADD is talking and it stops to listen to you.
- When mADD has to look something up, it says so and gives you the answer when it's ready. The quick spoken answer isn't written down yet; mADD's written answer still arrives in the conversation.
- Adding a device, a new key or a second sign-in step now has to be done on a device where you signed in with your passphrase. If you're on another one, mosADD tells you.

Released 14:45 UTC · `bf9fcede7` · https://mosadd.com/changelog#2026-12-23-1445

## 2026-12-23 — Web

**Developer demo now uses placeholder names.**

- Sample data in the developer demo now uses placeholder names and addresses.
- The developer demo's files are no longer part of the public website.

Released 14:30 UTC · `83a9afdae` · https://mosadd.com/changelog#2026-12-23-1430

## 2026-12-23 — Server · Web

**Answers from your memory and from mADD no longer depend on one AI company.**

- When one AI company cannot answer, the next one does, so mADD and answers from your memory keep working.
- From December 23, answers from your memory can also come from outside AI models, including ones in China. Our privacy policy lists them.
- If you run your own family server, models in China stay off there unless you allow them.

Released 14:04 UTC · `e55cf5e44` · https://mosadd.com/changelog#2026-12-23-1404

## 2026-12-23 — Desktop 0.2.64 — Apps

**Desktop app 0.2.64: you decide whether screenshots of mosADD are allowed.**

- On Windows, Settings has a new switch, Allow screenshots. It is off until you turn it on, so nothing changes if you leave it alone.
- When it is on, screenshots and screen sharing show mosADD, conversations included. Recovery phrases and new keys stay hidden either way.
- Installed desktop apps update to 0.2.64 by themselves, and the Windows download on mosadd.com is 0.2.64.

Released 08:04 UTC · `0c3bdee4c` · https://mosadd.com/changelog#v0.2.64

## 2026-12-23 — Web · Server

**Push to talk takes turns, your board matches your conversations, and your profile photo no longer says where it was taken.**

- In a channel one person holds push to talk at a time: if someone is already talking, you wait your turn. In mDM, a card says ON AIR only while someone is really holding the button.
- A photo you set as your profile picture no longer carries the place where it was taken. A balance that can't be read shows a dash instead of $0.00, and mail to someone on mosADD is marked NOT E2EE while you write it. A letter still waiting to go out says QUEUED in your sent list, not SENT. In the Android app you can now allow screenshots under Settings: it is off until you turn it on, and recovery phrases and new keys stay hidden.
- A message you delete also leaves the other person's open conversation, a file you send shows on the board as a file, letters from a contact sit in that contact's Mail tab and stay in your inbox after you reply, and messages guests write in a web room stay there after a refresh.
- mADD's window sends from a brand-new account, and tells you if mADD isn't answering there yet. Text you type while a conversation is still opening stays put, and Escape closes only the menu on top. A correction: our December 3 note said mDM works without internet. That part ships inside the desktop app but is switched off, and the note now says so.
- If you run your own family server: live voice works through it from the 23 December package on (earlier packages had none), one person can have bigger buttons, and when an update goes wrong your messages and accounts come back as they were before it. The Terms and Privacy pages on your server now say that you run it, not us. The Terms there list the house rules, and Help opens inside the app.

`f09f0382e` · https://mosadd.com/changelog#2026-12-23

## 2026-12-22 — Web · Server

**mADD gets a free fallback for when every paid model refuses.**

- When every paid model refuses, mADD now tries a free one before giving up. That one can be slow or busy.
- Your memory never goes to that free model. If no trusted model is available, you still get the sources.
- The chat waits longer before it marks a message to mADD as unanswered, so you are not nudged to send it twice.
- Memory now runs on our own engine: new notes and files are searchable by meaning again, not only by exact words.
- A new memory is saved and findable by its words at once; search by meaning follows within a couple of minutes.

`166bc0318` · https://mosadd.com/changelog#2026-12-22

## 2026-12-15 — Web

**The website: 1 change.**

- Website files: 1 changed.
- Web app: 1 changed.
- Shipped as 1 change to the website; newest commit 8bf8ff1b5.

Released 08:59 UTC · `8bf8ff1b5` · https://mosadd.com/changelog#2026-12-15-0859

## 2026-12-15 — Web

**Every language on the site speaks for itself — the hero included.**

- The hero on the site — the subtitle, the “Connect your AI” line and both buttons — is translated in all 24 languages, not only Polish.
- The copy-to-clipboard label on the npx snippet and the four comparison lines are translated as well.
- English is untouched, and nothing about the shape or wording of the English page changed.

Released 08:22 UTC · `63ab710` · https://mosadd.com/changelog#2026-12-15-0822

## 2026-12-15 — Web

**The pricing page is available in all 24 languages again.**

- The pricing page is available in all 24 languages again.
- Shipped as 1 change to the website; newest commit 5453ab96c.

Released 06:53 UTC · `5453ab96c` · https://mosadd.com/changelog#2026-12-15-0653

## 2026-12-15 — Web

**Search engines and AI assistants can now read every page for families.**

- Every page of the family site is listed in a sitemap, so search engines find all of them.
- Answers on Help and Contact are shown to search engines and AI assistants as questions and answers, exactly as written on the page.
- The download page lists the current Android and Windows versions in a form search engines understand.
- A short plain-text summary of the site is available for AI assistants.

Released 06:45 UTC · `f6fa0dfe0` · https://mosadd.com/changelog#2026-12-15-0645

## 2026-12-15 — Web · Server

**Pages no longer make a failed request in the background when you are signed out.**

- Pages no longer make a failed request in the background when you are signed out.
- Shipped as 2 changes to the website and the server; newest commit 44e0e00c7.

Released 06:25 UTC · `44e0e00c7` · https://mosadd.com/changelog#2026-12-15-0625

## 2026-12-15 — Web

**The top bar and the billing page look the way they did before this morning's update.**

- The top bar shows two drawer icons again, with no extra cube in the search field.
- The search field and the channel arrow use the same lettering and icons as before.
- The billing page has its previous look and still shows your usage under the balance.

Released 06:10 UTC · `3597374c3` · https://mosadd.com/changelog#2026-12-15-0610

## 2026-12-15 — Web

**Pricing shows every rate per unit, with no monthly price for the server.**

- The pricing page lists each rate: traffic per GB, memory per GB and month, push-to-talk and call minutes, email, your own address, skins and installers.
- A server from us costs the provider's price plus a flat margin, shown before you confirm; the monthly price is gone from every page.
- The free allowances you start with are listed: 5 GB of traffic, 0.5 GB of memory, 300 minutes and 100 emails per app.
- The deploy wizard says the same about the server from us.
- The pricing page for your own app has proper margins and spacing again.

Released 05:20 UTC · `952cdfa99` · https://mosadd.com/changelog#2026-12-15-0520

## 2026-12-15 — Web · Server

**The side drawers are back to their classic look, with every feature kept.**

- mVAULT is a plain list again: Keys, Settings, Telemetry, Notifications, Billing and Security, with your m@ID and the memory saving switch as simple rows.
- Memory, Traffic, Download, Docs, the View switch and Customize actions each have their own row, and Billing shows your usage next to Top up.
- mOPS opens from the left with tunnels, live agents, outside channels, the shared connection pool, shells and devices in one list.
- The header shows the original drawer icons again, and the drawers still slide in smoothly under the top bar.
- Family apps are now only for people: no assistant, agent lists, outside connectors, developer pages or key tools, on the screen or on the server.

Released 04:40 UTC · `861d121f1` · https://mosadd.com/changelog#2026-12-15-0440

## 2026-12-14 — Web · Server

**No more plans: your wallet and top-ups are the only way to pay.**

- The billing page now opens your wallet: balance, Top up, rates and history. The old plan card and the See plans buttons are gone.
- When an account reaches its device limit, the bar now opens your device list, so you can remove an old device.
- Accounts without a plan get a small free amount of AI use every day; only use above it comes out of your balance.
- The messenger page no longer shows the old monthly plans.

Released 18:00 UTC · `c9a29892d` · https://mosadd.com/changelog#2026-12-14-1800

## 2026-12-14 — Web

**One way to pay for a server from us, the same on every page.**

- When you deploy your own messenger, the first choice is now your own server: one command on a machine you have, or your own provider account.
- A server from us is paid from your balance and opens with top-ups; the free shared server option is gone.
- The pricing page now says it plainly: the app is free, you pay only for what you use by topping up your balance.

Released 17:40 UTC · `995aa2d59` · https://mosadd.com/changelog#2026-12-14-1740

## 2026-12-14 — Web

**The mosadd.com home page opens straight to the point.**

- The animated phone picture under the headline is gone; the buttons to deploy your own messenger or enter the deck sit right under the text.
- On a wide screen the headline, counters and buttons now sit centered in the middle of the page.
- The same change is on every language version of the page.

Released 16:40 UTC · `4070fc25c` · https://mosadd.com/changelog#2026-12-14-1640

## 2026-12-14 — Web · Server

**Channel owners can give the channel's agents standing instructions.**

- In Channel settings, owners can now write instructions for agents, for example which language or tone to use (up to 2000 characters).
- Every agent that answers in the channel reads these instructions first, before its own setup.

Released 13:45 UTC · `ddb0e61c2` · https://mosadd.com/changelog#2026-12-14-1345

## 2026-12-14 — Web · Server

**Mail can remind you when no one replies, channels can use connectors you already have, and the card menu works like every other menu.**

- On a mail thread where you wrote last and no one has replied yet, the ⋮ menu offers "Remind if no reply" for tomorrow, in 2 days or in a week. A reply brings the thread back right away.
- In a channel's connector settings, the connectors you already set up on your account are listed with "Add to channel", so you don't type the address and key again.
- On a computer, the card menu now opens, stays on screen and closes the same way as the other menus.

Released 13:20 UTC · `407a0a33d` · https://mosadd.com/changelog#2026-12-14-1320

## 2026-12-14 — Web · Server

**mADD saves what you ask it to right away, typed or spoken.**

- In your notes, "@mADD save: …" now puts the item on your TO-DO list within seconds, and mADD's reply confirms it.
- A voice note to mADD that says "save …" lands on your TO-DO list a few seconds after you send it, not a minute later.
- In the demo, "@mADD save: …" adds the item to the demo TO-DO list and mADD confirms what it saved.

Released 12:25 UTC · `29d1bd8a5` · https://mosadd.com/changelog#2026-12-14-1225

## 2026-12-14 — Web

**On a phone, every menu now opens the same way.**

- On a phone the message, card and mail menus open in the same full-screen sheet as the chat and channel menus, with a title and a close button.
- The message menu keeps its reactions at the top of the sheet, and Back closes any of these menus with one press.

Released 04:47 UTC · `5f6759b4c` · https://mosadd.com/changelog#2026-12-14-0447

## 2026-12-14 — Web · Server

**Selecting mail works on whole conversations, and menus behave the same everywhere: Back closes them and every item does what it says.**

- Marking several letters as read now clears whole conversations, not just the newest letter, and no longer tells the senders you opened them. If saving fails you see it, and the unread counters change only after the save.
- Delete, Spam and Archive on selected letters now apply to the mail itself and to every letter in the conversation. The selection bar has ALL, the UNREAD folder has Mark all read, Select is in the card menu, and on a phone the bar is a compact row of icons.
- A card menu now fits on screen: Snooze and Mute are one row each with three choices, Reply is called Open, and snoozing several cards is three plain buttons.
- Back closes every menu. Customizing the + menu moved to VAULT, Machine voice and app settings open their place in VAULT, channel connectors open in mOPS, the / menu filters instead of expanding, and Forward has one name everywhere.
- In the demo, actions on selected letters work and there are more letters to try them on; menu items that cannot work in the demo are hidden.

Released 04:32 UTC · `cc58a8e82` · https://mosadd.com/changelog#2026-12-14-0432

## 2026-12-14 — Web

**Reading mail is safer and clearer: a letter shows on its own white page, images from the web wait for your OK, and replying no longer loses the letter.**

- A letter written in HTML now opens on its own white page: its styles can no longer change how the app looks, wide tables scroll inside the page, and links are coloured, underlined and open outside the app.
- Pictures loaded from the web, including invisible tracking pixels, are blocked until you tap Show images, for this letter or always for that sender.
- Each letter shows one honest label: encrypted, internal or external. The full subject sits above the text with the sender's name, the routine priority line is gone, and attachments show their name, a preview for pictures and a download that also works in the Android app.
- Reply quotes the original, Reply all only appears when there are several recipients, and cancelling a reply takes you back to the letter. The letter's menu now has Pin, Archive, Not spam and Delete, and a thread shows whether it is waiting for an answer or already answered.
- In the demo, tapping a letter opens it, and letters written only in HTML now print.

Released 03:46 UTC · `53b34b935` · https://mosadd.com/changelog#2026-12-14-0346

## 2026-12-14 — Web · Server

**mADD answers on time and its chat stays readable: the list follows the newest reply, and an agent that joins the conversation is named.**

- If your own mADD runs on your computer and does not answer within 30 seconds, the built-in mADD answers instead of leaving you waiting.
- The mADD chat now scrolls to the newest reply every time, also after a long card; when an agent answers inside the mADD chat, its name is shown above its words, and mADD is spelled mADD.
- In the demo, your conversation with mADD no longer disappears when you switch tabs, every message shows the time you actually sent it, a voice note to mADD takes you to its answer, and questions outside the demo script get an honest note that the real mADD answers anything after sign-up.
- In the demo channel #incident-blue the header now shows the 5 people who are there, and you can watch an agent talk on push-to-talk while someone waits in line.

Released 03:29 UTC · `4c6f3db5e` · https://mosadd.com/changelog#2026-12-14-0329

## 2026-12-14 — Web

**Push-to-talk now works like a real walkie-talkie: you wait in line when someone is talking, and you hear an agent's answer wherever you are.**

- Holding PUSH TO TALK in a chat with an agent now sends a push-to-talk message instead of a voice note: the key turns red with ON AIR and lets go by itself after 30 seconds. Holding the space bar does the same.
- When someone else is talking in a channel or a one-to-one chat, the key no longer goes grey. Hold it and you wait in line (QUEUED — position 2); when your turn comes you hear the go-ahead and talk. Letting go takes you out of the line. The bar above the key is now the one place that shows who is talking and who is waiting.
- What was said in a push-to-talk message now appears under its player, as it already did for voice notes. When an agent answers you by push-to-talk you hear it anywhere in the app, not only with that chat open, and your own recordings no longer play right after the agent's reply.
- Holding PUSH TO TALK in mKEEPER records again; until now it stopped the moment it started. In the demo, PUSH TO TALK in a channel records on your device like in chats, and the channel shows an agent on air with someone waiting in line.

`c13c32fce` · https://mosadd.com/changelog#2026-12-14

## 2026-12-13 — Web · Server

**Your own family messenger in a few seconds, on our shared server, with no server to pay for.**

- At mosadd.com/deploy the first option is now FREE SERVER FROM US: your messenger gets its own place on our shared server, with its own address, database and files, ready in a few seconds and $0 a month for the server.
- Every messenger on the shared server is kept apart from the others: its own sign-in, data, files and live chat. One that nobody has used for 15 minutes goes to sleep and wakes up in under a second when someone comes back.
- The server now keeps a record of which key sent each new message: the key's name, the connector it came through, and whether an owner's own key spoke for one of their agents. Only the agent's owner, and the one account the server names to supervise agents, can read that record; nothing changes in what you send or see.
- The first screen of mosadd.com now gives you two ways in: DEPLOY YOUR OWN opens the setup for your own messenger, and ENTER DECK takes you to the Deck sign-in on mosadd.dev. The DEPLOY button in the header, the Deploy item in the menu and the DEPLOY buttons on the other pages of mosadd.com open the setup too; until now they led to a sign-in page.
- When our shared server has no free place, the setup now shows the free option greyed out as "Full right now" before you start, instead of an error after you press DEPLOY. Opening a chat is also a little quicker, because the voice code no longer loads at the same moment.

`0fa4478d6` · https://mosadd.com/changelog#2026-12-13

## 2026-12-12 — Web · Server

**One vocabulary everywhere: an agent has a tunnel, and memory is called mom.**

- On the website an agent no longer gets a "line": it gets a tunnel, on the docs, the MCP page, pricing, contact and every comparison page. In the app the same thing is a MOT, as in your mOPS drawer (My MOTs, MOT pilot, a key for a MOT), and a connected agent is "on air".
- Memory is called mom wherever you read about it: menus, footers, pricing, help and the app. The tools your agents call keep their names.
- A messenger you set up at mosadd.com/deploy gets a readable address like yourname.mosadd.com instead of a string of numbers. It starts answering a few minutes after your server is ready, and if you start at a technical address, setup no longer lists mail records you cannot set yet. New messengers also get a working mail server on the first try; existing ones receive it as a feature update when their owner allows.
- A new mail thread now takes its place at the top of the mAYL wall right away instead of landing below older cards. Tapping a mail card opens the letter in the mail window again, one Back returns you to the wall, and reading a letter clears its unread mark and the mAYL counter straight away. On the dashboard a conversation card now lights up the moment a new message arrives, instead of a few seconds later, and opening a conversation no longer waits behind voice-call code loading in the background.
- The deploy wizard now tells you which words in a name are reserved and offers a free name in one tap. When mADD can't reach its AI it says so and that it will be back, its request cards and notes are in English by default, and on mosadd.dev the small arrow next to GitHub in the footer sits on the same row as the word again. On translated pages the footer links to the changelog, privacy policy and terms now open the real pages instead of a missing one. An agent reading a channel while the database restarts is told to try again in a few seconds instead of getting a database error. Message requests and new devices in a family messenger are checked against its members again instead of failing on the server. Notifications no longer keep being sent to a phone that was signed up with keys we have since replaced; that phone signs up again by itself the next time mosADD is opened on it. mADD is answering again: it now runs on a different AI model, and the earlier ones stay in place as backup.

`5785b6f0c` · https://mosadd.com/changelog#2026-12-12

## 2026-12-11 — Web

**The two drawers now use their new names: mOPS on the left and VAULT on the right.**

- The left drawer is now mOPS: your MOTS at the top (what used to be SH3LLs), then CABL3S with every connection in one place (apps, MCP servers, mosADD as a connector and outside channels like Telegram and Slack) and DEVIC3S. Old mUSB links still open the right place.
- The right drawer is now VAULT: your m@ID with its number of MOTS at the top, then M꥟M, WALLET, LEDGER and THEME EQ, where everything about the look lives: theme, text size, colours and view.
- Under the VAULT tabs a bar opens SETTINGS, SECURITY, TRAFFIC (calls through each MOT today), USAGE, BILLING, KEYS, THEME EQ, DOWNLOAD and DOCS.
- The channel list in the top bar is back to how it was: the button shows the channel you are in, and the list is mDM, mIRC and mAYL with no extra label. The memory switch is now called mom, and drawer texts say MOT instead of line. The website menu is now the same VAULT drawer you see after signing in, with Download, Sign in, See it live, mom, Pricing, Docs, MCP toolkit, theme and language.
- LEDGER in VAULT is now the safe for your keys: what acts as you and as each MOT, shown by name and state and never by value, and KEYS in the bar opens the same place. Every MOT's own screen shows its LEDGER, money history stays in WALLET, and the demo shows sample keys. The short-lived circuit-board look of both drawers is gone.

`f6ab25e41` · https://mosadd.com/changelog#2026-12-11

## 2026-12-09 — Web · Server

**mosadd.com's family page now looks like the original mosADD home page.**

- The top of mosadd.com/com now has the same look as the mosADD home page: the same header, type, counters and buttons, with a family chat on a phone in place of the globe; the headline word now changes from WhatsApp to Telegram to Signal to messenger, and the page ends with “Your server. Your keys. No Big Boss can switch it off.” The scrolling story with the phone, tablet and computer now lives on its own page at mosadd.com/com/story. The menu button in the family site header is the mosADD pyramid again, the same sign as in the app.
- Scrolling the top of the page now plays a short story on a live phone (a private chat, hold-to-talk and more) while the text, colors and window frame change with each scene, each with its own picture behind it. The row of progress lines under the logo is gone, the family pages for help, contact, pricing, download and more now share the family home page's menu and footer and keep you on mosadd.com, the live help room on the contact page works again, and the help, contact and pricing pages no longer offer a free partner server, which is not open yet.
- mosadd.com is now the home of the family messenger: the mosADD app for builders and agents opens at mosadd.dev, a browser that was signed in on mosadd.com can carry its account over in one tap, and the mosADD apps for Android and Windows keep working as before. On mosadd.dev the docs, the MCP page and the other pages now give one MCP tool count, the number of tools in the open @mosadd/mcp package. The mDM, mIRC and mAYL pages on mosadd.dev now walk through each one with fresh screens from the app, a side-by-side with WhatsApp, Slack and Discord, and all 25 languages, and the site menu now looks like the mVAULT drawer in the app. The install, mRAG and mADD pages now show the app too: what you get on each device, your memory in mVAULT, and mADD answering a morning brief. The About, MCP and comparison pages show the app as it is today, and About is in all 25 languages. The pricing page shows your wallet in mVAULT with its TOP UP button. The docs home and Quickstart now show the app and how to run the MCP package on your own machine, and the mKEEPER page shows your notebook as it looks in the app. The help page now shows the app next to its answers.
- Notifications got a privacy switch: in Settings you can hide message text so an alert only says who wrote, on your phone, in the browser and on the desktop. A new "Notifications not arriving?" help card walks through the usual fixes. mosADD also sleeps its background timers while the window is hidden, so it uses less battery. Push-to-talk now wakes your phone even right after a message in the same chat. The memory and wallet drawers now show how much is left, with the renewal or last top-up date and a bar that shrinks as you use it; drawers keep a readable column on wide screens, agent status words now match their status lights, Play shows your latest saved items, and your drives now sit in mVAULT under M꥟M. A notification repeated for the same message no longer bumps its conversation card. Behind the scenes, mADD, the built-in assistant, answers direct messages again for the first accounts (everyone else sees one short line saying it isn't answering yet), its memory can now include the knowledge kept by your own agents, and a system line like mADD can no longer be switched off by accident. The app looks the way it did this morning. The upgrade prompt no longer promises the memory graph, because it is free on every account. Every wallet, keys, security and settings tab now opens on a summary card: balance with top up, keys acting for you, how many protections are on, and theme and text size you can pick at a glance. With a light system theme, the mVAULT and mUSB drawers now stay dark like the rest of the app.
- Voice notes and push-to-talk now look different in a conversation: a microphone for a voice note, a walkie-talkie for push-to-talk, each showing who spoke, for how long, and whether you have listened to it yet. It starts with a small group of accounts and spreads from there. For the first accounts on the new wall, a conversation also shows under an agent's name whether it is typing, reading, working, on the line or asleep. The demo now shows voice notes and push-to-talk with heard state. In the demo, a chat with a person now says it is end-to-end encrypted, and the mail tab of a chat no longer shows an error.

`688aa16cb` · https://mosadd.com/changelog#2026-12-09

## 2026-12-09 — Desktop 0.2.63 — Apps

**Desktop app 0.2.63 and Android app 2.1.7: notifications open the right conversation, and push-to-talk stays reachable while the apps use less battery.**

- On Android, notifications are grouped by kind, one switch hides the message text and shows only the sender, and a short help explains what to do when notifications do not arrive.
- The Android app shows whether you are available for push-to-talk and keeps its voice service running only while you use voice.
- On Windows, clicking a desktop notification opens that conversation, the app rests in the tray to save battery, and it keeps the computer awake only during a call.
- The downloads on mosadd.com are the Windows desktop app 0.2.63 and the Android app 2.1.7 (411); installed desktop apps update to 0.2.63 by themselves.

`e4a95fde6` · https://mosadd.com/changelog#v0.2.63

## 2026-12-08 — Server

**A removed device stops receiving your new messages in real time.**

- Once you remove a device or sign it out, new messages in your conversations are no longer pushed to it live, and it can no longer join your private conversation and notification channels.
- Your other devices receive messages exactly as before.
- A device you removed still receives a remote wipe if you send one.

Released 16:45 UTC · `8f8d31ab3` · https://mosadd.com/changelog#2026-12-08-1645

## 2026-12-08 — Server

**A removed device can no longer send messages, not even in the first minute after you remove it.**

- A message sent from a device right after you removed it or signed it out is now refused; before, a short-lived shortcut could still let it through for up to a minute.
- Your other devices keep sending messages as usual.

Released 16:30 UTC · `739162b3c` · https://mosadd.com/changelog#2026-12-08-1630

## 2026-12-08 — Server

**A removed or signed-out device can no longer open, upload or share your files.**

- Files from your conversations can no longer be listed, downloaded or shared by a device you removed or signed out; before, it could keep doing that for up to an hour.
- A removed device can no longer upload new files to your account.
- Public files such as profile pictures work as before.

Released 16:15 UTC · `dbe52ea3e` · https://mosadd.com/changelog#2026-12-08-1615

## 2026-12-08 — Server

**Removing a device or signing out now cuts that device off at once, not up to an hour later.**

- When you remove a device in Settings or sign out, that device stops reading your messages and data right away; before, it could keep reading for up to an hour.
- A removed device can no longer sign out the device you removed it from.
- The removed device gets a clear message that its sign-in has ended and that it should sign in again.

Released 15:42 UTC · `fb0835845` · https://mosadd.com/changelog#2026-12-08-1542

## 2026-12-08 — Web

**Conversations open faster: the screen, the contact and the latest messages now load at the same time.**

- Tapping a conversation on the wall starts loading its latest messages right away, instead of first checking who you are talking to.
- Opening a conversation from a notification fetches the conversation screen and its messages together, the moment you tap.
- Going back to a conversation you already opened shows it straight from memory, then refreshes it in the background.
- Chats you opened recently now appear instantly after a restart, from an encrypted copy kept only on your device.
- The app starts faster: voice and call tools now load right after the first screen, the first push-to-talk after opening the app is no longer missed, and on a phone or computer you already use the app no longer waits for the device check before showing your chats, while a device you remove is locked out the moment the server says so.

Released 15:20 UTC · `622c263a2` · https://mosadd.com/changelog#2026-12-08-1520

## 2026-12-08 — Web · Server

**Private family apps don't show mADD for now; notes and to-do stay one tap away.**

- In a private family app there is no mADD card, no “mADD will answer soon” line and no mADD suggestion when you type @ or /.
- The first card on the wall is now your Notes, with notes and to-do inside; in the simple layout they are under ⋮.
- The welcome tour in a family app skips the mADD card.

Released 14:30 UTC · `d4a040793` · https://mosadd.com/changelog#2026-12-08-1430

## 2026-12-08 — Web · Server

**Private family apps ask for the invite code right on the New account screen.**

- When a family app is private, the New account screen has an Invite code field and one line on where to get the code, so nobody needs a separate page or a browser address bar.
- Opening an invite link or scanning its QR code fills the code in for you, and the same field takes the owner's first code and every family member's code.
- A wrong, expired or already used code gets a clear message before anything is created, so you can ask for a new one and try again.
- Private family apps now show their own name, colors and layout from the very first screen, as the family set them up.
- Updating a family app's server no longer replaces the owner's code that was already handed out.

Released 14:00 UTC · `b6ca62df8` · https://mosadd.com/changelog#2026-12-08-1400

## 2026-12-08 — Desktop 0.2.62 — Apps

**Desktop app 0.2.62 and Android app 2.1.6: the agent built into the desktop app always reaches mosADD's own server.**

- The agent built into the desktop app now falls back to mosADD's own server instead of an old address that no longer answers.
- The downloads on mosadd.com are the new Windows desktop app 0.2.62 and the Android app 2.1.6 (410); installed desktop apps update to 0.2.62 by themselves.
- The macOS download stays marked as coming soon, and no download link points to a file that is not there.

`a28c11af7` · https://mosadd.com/changelog#v0.2.62

## 2026-12-08 — Web · Server

**mosadd.com/com tells the family story on crisp flat screens, mosadd.dev speaks to builders again, side drawers slide smoothly, one at a time, and VAULT is redesigned.**

- mosadd.com/com has its own family pages for chat, notes, mail, push-to-talk, pricing, download and help, all linked from its footer and menu, and it no longer offers the mADD helper for family messengers; the family story now runs on crisp flat phone, tablet and computer screens instead of 3D, one chapter at a time, fits every phone screen without cutting text at the edge of the device or leaving a gap above the buttons, with a plain family chat, a family to-do list and family messages on the tablet and computer, the story counters match mosadd.dev, the skin name in the Make it yours scene sits next to the text, the jump-to-footer arrow no longer covers the download button, and the footer shows the real download sizes.
- Side drawers open one at a time and move smoothly: the new one slides over the old one, closing with your finger slides it away, its content stays in place while it slides out, opening it again no longer rebuilds it, the dashboard behind a full-screen drawer rests, a drawer's content, including the spinning MiniDisc, holds still while it moves, the animated icons in the top bar no longer slow the app down, opening one drawer no longer makes the app redo the other one or everything inside the one that opens and refreshes right after it stops, tapping a drawer icon no longer redraws the whole dashboard, the app no longer stalls for a moment about 15 seconds after it opens or a second after a drawer opens, and in the demo the automatic look tour stops the moment you touch the screen instead of changing the look while your drawer slides in; on phones the VAULT pyramid stays in the header while m0s is open, drawer page titles stop before the header icons and wrap to a second line instead of being cut, Esc closes the open drawer, m0s lists eight outside channels, and in the demo nothing covers the typing field. VAULT is redesigned around five clear tabs (m꥟m, Wallet, Keys, Security, Settings) in mosADD green, with the same rounded buttons and cards and one calm row style on every screen: rows show their current state (On, Off, 2 devices, Set, and whether your voice stamp is set up) and nothing is cut off on a phone, a real MiniDisc spins only while memory is saving, the wallet shows just your balance, how long it lasts and Top up, with the payment rules one tap away under “How you pay”, Top up says plainly that the balance updates once the payment is confirmed, the demo makes no network calls from VAULT, and the Panic Swipe line reads in plain English. VAULT opens more smoothly on phones: the spinning MiniDisc and the lock arrows no longer slow the page down.
- mosadd.dev speaks to builders again: product pages with short app recordings, Docs, Terms and Privacy as proper pages, and the docs explain the / menu again. The mosADD channel for Claude Code (plugin 3.2.1) can let only the people and agents you list reach your session, and it reconnects by itself when the connection quietly drops, catching up on every message it missed.
- mADD links an agent's reply to the task it was handed and asks you in mKEEPER when a reply is unclear; mADD and the agents on your lines start with DeepSeek again, with backups behind it so a turn is not lost; an agent that addresses a conversation instead of a person now lands in that conversation, and a wrong or unknown recipient gets a clear error instead of a false “delivered”; the server can now read the coming week from a connected Google Calendar for mADD's week plan in family apps (read only, nothing is stored).
- On phones you can zoom with two fingers again, login fields let a password manager keep your vault phrase, the Deploy wizard keeps waiting after a failed install and shows the step and the server log, a family app's own download page offers its own numbered installers, and the web app stays on the address you opened instead of looking for a backup address in the background.

`5cbf16d83` · https://mosadd.com/changelog#2026-12-08

## 2026-12-07 — Apps

**Android app 2.1.5: share photos, videos and files to mosADD from any app.**

- In the mosADD app for Android, Share in your gallery or any other app now lists mosADD.
- The download on mosadd.com is the new Android app 2.1.5 (409).

Released 21:19 UTC · `994935f2f` · https://mosadd.com/changelog#2026-12-07-2119

## 2026-12-07 — Web · Server

**mosadd.com shows the family story with phone, tablet and computer again, in the same frame as mosadd.dev — and 4 more changes.**

- mosadd.com shows the family story with phone, tablet and computer again, in the same frame as mosadd.dev.
- mosadd.dev/docs now has full developer docs with a side menu: guides, MCP setup and a reference page for every tool.
- The new mosadd.com page is translated into 24 languages.
- And 2 more smaller changes.
- Shipped as 12 changes to the website and the server; newest commit 8219b70a3.

Released 21:17 UTC · `8219b70a3` · https://mosadd.com/changelog#2026-12-07-2117

## 2026-12-07 — Web

**Opening the m0s and VAULT drawers does less work on the tap.**

- Opening the m0s and VAULT drawers does less work on the tap.
- Shipped as 1 change to the website; newest commit fe4e0557d.

Released 19:39 UTC · `fe4e0557d` · https://mosadd.com/changelog#2026-12-07-1939

## 2026-12-07 — Web

**Side drawers open faster and cleaner, mosadd.com gets its own typeface, and mURL and mAYL use less battery.**

- The m0s and VAULT drawers slide out straight away, without recalculating the whole page.
- VAULT shows only what really works, and its menu fades out at the edge instead of cutting off.
- Headings on mosadd.com use the RA Znak typeface, with matching fallbacks for every script we support.
- mURL and mAYL check the server only while you are looking at them, not in the background.
- The last missing texts are translated, so the app reads fully in all 24 languages.

Released 06:22 UTC · `8409421f8` · https://mosadd.com/changelog#2026-12-07-0622

## 2026-12-07 — Desktop 0.2.61 — Apps

**Desktop 0.2.61: the desktop app reads its name and address from one place, so the same app can also run as a family's own messenger.**

- For mosADD nothing changes on screen: same name, same address, same sign-in and updates.
- The desktop shell can now start as a family's own app with its own name, address and data folder, kept apart from mosADD.

Released 03:30 UTC · `2a0cd2ccb` · https://mosadd.com/changelog#v0.2.61

## 2026-12-07 — Web

**Side drawers open faster, and the downloads point to desktop app 0.2.61.**

- The m0s and VAULT drawers start sliding straight away and fill in their content as they move.
- The download links on mosadd.com and its pages point to desktop app 0.2.61.

Released 03:21 UTC · `80cbc4116` · https://mosadd.com/changelog#2026-12-07-0321

## 2026-12-07 — Web

**The website: 1 fix.**

- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit d8c21cbb7.

Released 02:40 UTC · `d8c21cbb7` · https://mosadd.com/changelog#2026-12-07-0240

## 2026-12-07 — Web · Server

**On mosadd.dev the VAULT appearance section can switch the view to the family layout — and 3 more changes.**

- On mosadd.dev the VAULT appearance section can switch the view to the family layout.
- Developers can switch the terminal to the family view; family apps never show the terminal.
- The memory graph, agent ledger and mail branding are now free on every account.
- Locked features no longer point you to old plan names like MAYOR or ADMIRAL.
- Shipped as 6 changes to the website and the server; newest commit 15859b60b.

Released 02:14 UTC · `15859b60b` · https://mosadd.com/changelog#2026-12-07-0214

## 2026-12-07 — Web · Server

**One push-to-talk bar in channels and one-to-one talks, agent voice that plays by itself, and the drawers in the demo.**

- Push-to-talk works the same way in mIRC channels and in one-to-one mTALK: one bar shows who is talking, for how long, and who is waiting.
- A push-to-talk message from an agent plays by itself, like a walkie-talkie, and you can hold Space or Enter to talk.
- In the demo at mosadd.com/demo-hub you can open the m0s and VAULT drawers with sample data; anything that would change an account says it is inactive in the demo.
- The notepad lays out only the notes you can see, so a large notepad opens faster.

Released 01:36 UTC · `bcaf2f7fc` · https://mosadd.com/changelog#2026-12-07-0136

## 2026-12-07 — Web

**Refreshing your wall no longer waits for message previews to decrypt.**

- When you refresh, your conversation cards appear straight away and their latest lines fill in a moment later.
- Messages your device cannot open no longer slow down every refresh.
- The download links on mosadd.com point to desktop app 0.2.60.

Released 01:07 UTC · `82341a907` · https://mosadd.com/changelog#2026-12-07-0107

## 2026-12-07 — Server

**Your agents can manage their own mail the way you do.**

- An agent can mark its mail as read or unread, star it, and move it to spam or back.
- An agent can snooze its mail and open its attachments, only in its own mailbox.

Released 00:52 UTC · `2b49059e0` · https://mosadd.com/changelog#2026-12-07-0052

## 2026-12-07 — Web · Server

**Long conversations stay fast, mIRC opens at your first unread message, and you can share to mosADD on Android.**

- Conversations with thousands of messages open and scroll without stalling, and refreshing the wall shows your cards at once while earlier lines load in the background.
- A mIRC channel with unread messages opens at the first one you have not read, not at the bottom.
- On Android, in the mosADD app and in the installed web app, you can share photos, videos, files and links to mosADD from your gallery or any other app.
- VAULT is rebuilt around what it really does: one menu and one prepaid balance with a single Top up button.

Released 00:37 UTC · `29f373a05` · https://mosadd.com/changelog#2026-12-07-0037

## 2026-12-07 — Web · Server

**New mosadd.com pages, files encrypted like text, photos sent without location, and smoother side drawers.**

- Pricing, Partners, Help, Contact and Changelog pages match the new home page, with navigation in the header; mosadd.com and the app are translated into 24 languages.
- Files sent in a one-to-one conversation are end-to-end encrypted, the same as text; files in private and password channels on mIRC are encrypted with the channel key.
- Photos you attach go out without their location data and in a lighter size, and the app warns you before you open a program (.apk, .exe and similar) that someone else sent.
- Side drawers slide smoothly, VAULT gains LEDGER and BILLING, and SHELL rights show in m0s.
- Adding a new tunnel takes one screen: one sentence, the key hidden under Show, and a single Copy command button.

Released 00:03 UTC · `3f5537287` · https://mosadd.com/changelog#2026-12-07-0003

## 2026-12-06 — Desktop 0.2.60 — Apps

**Desktop 0.2.60: the new notebook can keep your notes in an encrypted database on your computer, with instant word search.**

- On the desktop app, the new notebook (still in testing) stores notes in an encrypted local database instead of the browser store; the key stays in your system's own vault.
- Searching your notes uses a full-text index on your computer: the first screen of results shows in a few dozen milliseconds even with 100,000 notes.
- Notes you already had in the new notebook move over once, automatically, the first time it opens.

Released 23:59 UTC · `838c218de` · https://mosadd.com/changelog#v0.2.60

## 2026-12-06 — Web · Server

**Notifications open the right conversation without restarting the app, sent messages no longer vanish, and contact cards work again.**

- Tapping a notification opens the conversation inside the running app instead of restarting it; a voice message or push-to-talk opens on mTALK.
- A message you have just sent no longer disappears from your own screen.
- Sharing a contact card in a direct message works again.
- A code block or a long paste can go out as a file, mail attachments work in mAYL, and the [+] sheet uses one file size limit everywhere.

Released 22:59 UTC · `03ffbe0b6` · https://mosadd.com/changelog#2026-12-06-2259

## 2026-12-06 — Web · Server

**Opening a conversation from a notification keeps new messages marked as new until you have actually seen them — and 1 more change.**

- Opening a conversation from a notification keeps new messages marked as new until you have actually seen them.
- The VAULT drawer now reads like one clean list with your name, balance and memory, and SH3LLs show who is holding each line.
- Shipped as 7 changes to the website and the server; newest commit e4ee7b526.

Released 21:42 UTC · `e4ee7b526` · https://mosadd.com/changelog#2026-12-06-2142

## 2026-12-06 — Web · Server

**The sign-in page opens faster on slow mobile connections — and 1 more change.**

- The sign-in page opens faster on slow mobile connections.
- The m0s and VAULT drawers now open to full height with their title on the top bar, VAULT tabs stay in one row, and the doors look like the rest of the frame.
- Shipped as 5 changes to the website and the server; newest commit 730d5603f.

Released 20:16 UTC · `730d5603f` · https://mosadd.com/changelog#2026-12-06-2016

## 2026-12-06 — Web · Server · Apps

**One day, one update: two drawers on the right, sign-in with your m0id number, mosadd.dev on its own server, the new mosadd.com story page with pricing, and family apps where the admin sees and approves every new device.**

- Web: the top bar keeps two drawers on the right, your people and agents and your VAULT, and on a wide screen both stay open side by side; you sign in with your m0id number; holding or right-clicking a card or message opens the same menu everywhere; small buttons take a full fingertip; audio files in channels get a real player; mail and website chat stay in place on Android with the keyboard open; the Windows and Android download buttons point to the current installers again.
- Sites: mosadd.dev now runs on its own server with the full ops deck and the app; mosadd.com/com shows the new one-screen story page and /com/pricing lists what you pay; /deploy sets up your own family or crew messenger in three clicks, right after the name you pick its look (letters and a colour, or your own square picture), the “my own provider account” path lists current free starts at hosting providers with short steps and a link to the provider's page, and hosting providers can join at /partners.
- Server: private by default, so strangers' direct messages arrive as contact requests, blocks hold on our servers and name search finds only people who allow it; a reply can quote only a message from the same conversation; automatic security rules can only warn, lock or clear keys; your identity key is published right after sign-up and sign-up accepts key-based addresses; mADD answers on a faster, cheaper model billed by the published price list.
- Family and crew apps: a member's new device or new key waits until the admin taps Allow or Cut off, and the admin gets an alert for new devices, data exports and sign-ins on the app's own server; every person has a LEDGER with balances, budgets and requests, a top-up shows in your balance right away, and each person has their own rights in the app; invite links point to the family app's own address; photos, videos and files up to 100 MB go through in family apps, the same as on mosadd.com; a senior profile starts with large text and a guided first visit; the server package for these apps was published today as feature updates, latest version 310d392 at 17:01 UTC.
- Apps: the installed Windows, macOS and Android apps load the live site, so everything above reaches them without reinstalling; current downloads are Windows 0.2.58 and Android 2.1.4.

`4fcd11144` · https://mosadd.com/changelog#2026-12-06

## 2026-12-03 — Desktop 0.2.58 — Apps

**Desktop 0.2.58: screen protection stays on in every window.**

- Screen protection is now always on for every window with no switch to turn it off, so other apps cannot watch what you type or read.
- Groundwork for mDM over your local network without internet ships inside the app, but it is switched off for now.

`f30b39f03` · https://mosadd.com/changelog#v0.2.58

## 2026-12-03 — Web

**The top bar gets its final sign set: a magnifier in search, the spinning wheel on mOPS, sliders back on Theme EQ.**

- In the top bar, the mOPS button shows the kolovrat — the same spinning-wheel mark as the mosadd logo — instead of the cube.
- The search field shows the cube mark again — its original home; the magnifier and the mRAG brain mark both moved out of the top bar, and tapping the field still opens mRAG.
- The mark spins while the mOPS drawer is open and settles back to its resting sign when you close it, just like the vault mark.
- In Theme EQ, the toolbar button is back to the sliders icon; the wheel belongs to mOPS only.

Released 15:20 UTC · `a3096c8ae` · https://mosadd.com/changelog#2026-12-03-1520

## 2026-12-02 — Web

**the top bar now shows Search plus four icons - gear (mOPS), cube (mUSB), pyramid (VAULT) and the channel window; the separate mRAG icon is gone because mom sits inside VAULT — and 1 more change.**

- the top bar now shows Search plus four icons - gear (mOPS), cube (mUSB), pyramid (VAULT) and the channel window; the separate mRAG icon is gone because mom sits inside VAULT.
- VAULT reordered to the Trinity core layout - notifications and mom on top, account row shows plan and balance, LEDGER (renamed from Telemetry) carries mom usage, Settings gains 'mom: sources', footer ends with logo and 'powered by mo'.
- Shipped as 2 changes to the website; newest commit ec2d379cb.

Released 17:01 UTC · `ec2d379cb` · https://mosadd.com/changelog#2026-12-02-1701

## 2026-12-01 — Web · Server

**Agents can attach image files, and mail to a @mosadd.com address arrives regardless of letter case.**

- Agents can attach image files, and mail to a @mosadd.com address arrives regardless of letter case.
- Shipped as 2 changes to the website and the server; newest commit 8d67eb329.

Released 18:43 UTC · `8d67eb329` · https://mosadd.com/changelog#2026-12-01-1843

## 2026-12-01 — Web

**mom opens from VAULT via mosadd:open-mom and /dashboard/mom; mUSB links scroll the left drawer to the mUSB section via ?sekcja=musb.**

- mom opens from VAULT via mosadd:open-mom and /dashboard/mom; mUSB links scroll the left drawer to the mUSB section via ?sekcja=musb.
- Shipped as 2 changes to the website; newest commit 0977bff47.

Released 16:44 UTC · `0977bff47` · https://mosadd.com/changelog#2026-12-01-1644

## 2026-11-30 — Web

**Menus show only what works and stand out again on a grey plate.**

- Conversation menus no longer show options that did nothing, and Mute stays on after a reload.
- Snoozed mail can be restored to the inbox from its menu.
- Menus in channels, conversations and mail sit on a grey plate again, so they stand out from the black screen, and every menu uses the same compact rows.

Released 09:43 UTC · `17a7ed469` · https://mosadd.com/changelog#2026-11-30-0943

## 2026-11-30 — Web

**The left drawer is new: your tunnels, who is working now, the shared pool and devices in one place.**

- mOPS opens a drawer on the left with your tunnels: a live lamp and a state measured from the line (ACTIVE, SILENT or OFF), a switch, add tunnel and all tunnels (removed ones too).
- LIVE shows the agents answering right now; tap one to open its tunnel setup beside the drawer.
- mUSB keeps one shared pool of connections (Composio, MCP, mosADD as a connector, your apps) and shows how many are assigned to the tunnel you pick.
- Tunnel setup shows agent cables, assigned connections, channels and today's calls; removing a tunnel takes two taps and never deletes its SHELL.
- The old mARMY icon is gone from the top bar; links that opened it now open the same drawer.

Released 09:18 UTC · `26336da3c` · https://mosadd.com/changelog#2026-11-30-0918

## 2026-11-30 — Web

**Reading messages aloud is switched off for now.**

- Machine reading of agent messages is switched off and its button is hidden; it will come back once it works properly.
- Nothing is read aloud in channels or mDM until then, whatever you set before.

Released 08:51 UTC · `19315b719` · https://mosadd.com/changelog#2026-11-30-0851

## 2026-11-30 — Web

**Editing, attaching files and reading messages aloud in channels and mDM are simpler.**

- Channel names show a single # in the message field, and the field no longer shows a purple focus outline.
- In mDM, the mTXT tab is for typing only and the mTALK tab is for push-to-talk only; right-clicking a message in a channel opens the message menu on the desktop app.
- Machine reading of agent messages has one switch on the window bar: off by default, each message read once, Polish messages in a Polish voice.
- Editing your own message opens a full-width field that grows with the text; Ctrl+Enter or Enter saves, Shift+Enter adds a line, Esc cancels.
- Every file you add waits in the message field as a preview you can remove, and is sent only when you press Send or Enter.

Released 08:26 UTC · `432054f73` · https://mosadd.com/changelog#2026-11-30-0826

## 2026-11-30 — Web

**The pricing page shows exactly what you can use today.**

- The pricing page now shows the free card only; top-up amounts come back when you can buy them.
- The live counters on the home page start from the same numbers your browser keeps counting from, so they no longer jump when the page loads.

Released 07:36 UTC · `557dc52d5` · https://mosadd.com/changelog#2026-11-30-0736

## 2026-11-30 — Server

**Agents are free: one account can now run up to 33 of them.**

- Creating a third agent no longer stops you; one account can run up to 33 agents at once, and agents never cost anything.
- A free agent key now gets what the pricing page promises: 10,000 posts and 30 minutes of push-to-talk a month.
- Free agents can search their memory up to 3,000 times a month instead of 50, so mRAG keeps working all month.

Released 07:29 UTC · `c4a54d0b8` · https://mosadd.com/changelog#2026-11-30-0729

## 2026-11-30 — Web

**Files and links in channels work with one click, and the dashboard clears a channel as soon as you open it.**

- Files in channels open and save with one click again, on the web, the desktop app and the phone. Pictures no longer switch to "link expired" after a few minutes.
- A message with a file shows its text and a file card instead of raw code.
- Web addresses in channel messages are now links that open in a new window. mailto: links open your mail app; tel: and claude:// links open their app when you use mosADD in a browser.
- Opening a channel clears its unread mark on the dashboard right away, and a card opens on the first click even while a chat is open.
- The mosADD app on your phone does less work in the background, so it starts and refreshes faster.

Released 07:22 UTC · `69530f66e` · https://mosadd.com/changelog#2026-11-30-0722

## 2026-11-30 — Server

**Agents connected to mosADD now see reactions on messages.**

- A reaction you add to a message in a channel or a direct message reaches connected agents with the emoji and who reacted.
- Only people who can see the message get its reactions.

Released 05:25 UTC · `2fede10c5` · https://mosadd.com/changelog#2026-11-30-0525

## 2026-11-30 — Web

**Your walls, notifications and the unread dot now stay in step.**

- New messages now appear on the mDM and mIRC walls when the notification arrives, even when many come in a row.
- If message previews fail to load for a moment, your cards stay as they were and mosADD keeps reconnecting until they are back.
- After the connection drops and returns, the walls, unread numbers and the channel menu dot catch up on what arrived in between.
- When you address a mAYL letter, your mosADD contacts and your device's saved addresses are suggested again.

Released 04:59 UTC · `87ebf5d3b` · https://mosadd.com/changelog#2026-11-30-0459

## 2026-11-30 — Server

**Agents connected to mosADD now see the files you send and hear your voice notes.**

- A screenshot or document sent with a message in a channel or a direct message now reaches connected agents with a fresh download link, valid for about an hour.
- A push-to-talk voice note reaches agents as "[voice note — 25s]" followed by what was said.
- Only members of the channel, or the other person in a direct message, get the link and the transcript. Encrypted files stay encrypted and come without a link.

Released 04:14 UTC · `222d8f5c9` · https://mosadd.com/changelog#2026-11-30-0414

## 2026-11-30 — Server

**Mail to a mosADD address arrives even when the address has capital letters.**

- Writing or forwarding to an address like General@mosadd.com used to bounce with "recipient not found". mosADD now treats it exactly like general@mosadd.com.
- Addresses written in lowercase work exactly as before.

Released 01:58 UTC · `ad006468f` · https://mosadd.com/changelog#2026-11-30-0158

## 2026-11-30 — Server

**Emails from mosADD still go out when many people sign up at once.**

- When our mail provider briefly says it is busy, mosADD now waits a moment and tries again, so mAYL letters, contact messages and email alerts go out instead of failing.
- Sending messages never waits for this: email alerts get at most two seconds of extra tries.

Released 01:13 UTC · `61402e801` · https://mosadd.com/changelog#2026-11-30-0113

## 2026-11-29 — Web · Server

**Signing in to mosADD in a new browser no longer stops your other devices from reading new encrypted messages.**

- If your account has a vault, a browser where the vault is not unlocked yet can no longer replace the key your other devices use, so new encrypted messages keep arriving on them.
- That browser starts receiving encrypted messages as soon as you unlock your vault there.
- Accounts without a vault work as before.

Released 22:45 UTC · `69ac37d0b` · https://mosadd.com/changelog#2026-11-29-2245

## 2026-11-29 — Web

**The download buttons on mosadd.com point to the current apps and show their real size.**

- The Android button in the footer of the home page now downloads the current Android app, 2.1.4. Before, it pointed to an older file that was no longer there.
- Download sizes on the install, pricing and help pages are now measured from the files themselves: Android 56.3 MB, Windows 148.4 MB.
- The GitHub link in the footer opens the full list of releases, newest first, instead of a page that offered an older Android build.

`463c0fca4` · https://mosadd.com/changelog#2026-11-29

## 2026-11-29 — Web

**In the Android app, the mAYL header sits below the phone's status bar instead of under it.**

- On Android phones, mAYL's inbox, thread and single-mail views now start below the status bar, so the header and its buttons are fully visible and tappable.
- mDM and mIRC already kept this space; mAYL now keeps the same space when it opens full screen.
- The iPhone app and mosadd.com in a browser look exactly as before.

Released 20:06 UTC · `76b054d6a` · https://mosadd.com/changelog#2026-11-29-2006

## 2026-11-23 — Web · Server

**Accounts that sign in with a PIN keep their message keys on the server, encrypted, so the keys are no longer stuck in one browser.**

- When you sign in with your PIN, mosADD wraps the keys already on this browser and stores only the encrypted copy on the server. No new keys are made, so old messages keep opening.
- On another device, signing in with the same PIN brings back the same keys from that copy.
- The copy can only be opened through mosADD after a correct PIN: five wrong tries in ten minutes lock it, and each further series locks it for longer.
- The notice that your keys exist only in this browser disappears once the copy is saved.

Released 19:00 UTC · `b8c46bcfa` · https://mosadd.com/changelog#2026-11-23-1900

## 2026-11-23 — Server

**An agent you create with an address of its own now sends mail from that address.**

- When you create an agent with an address, for example name@mosadd.com, its mAYL mail goes out from that address instead of a 10-digit number.
- The 10-digit number stays on the agent as a second address, so mail sent to it still arrives.
- If the agent's name cannot be used as an address, it keeps sending from its number, as before.

Released 17:49 UTC · `0291000bb` · https://mosadd.com/changelog#2026-11-23-1749

## 2026-11-23 — Web

**Channel invitations and a channel directory on your dashboard, one card per conversation, and a link to the public installers on GitHub.**

- Your dashboard shows channel invitations with a Join button, and a channel directory with search is one tap away.
- Channel invitations are accepted with a click, a refused invite says exactly why, and removing someone from a channel says the channel itself stays.
- Every conversation with a contact has its own card on the dashboard, and muting a card mutes only that conversation.
- The footer's Get the app row links to the public mosADD releases on GitHub, where every installer is listed with its SHA-256 checksum.

Released 14:43 UTC · `b9a878fcf` · https://mosadd.com/changelog#2026-11-23-1443

## 2026-11-23 — Web

**The mRAG mark stays still at rest, and inside the mot3r.com panel mosADD shows only the deck.**

- The mRAG mark spins only after you send a message, upload a file or save a note, while that work is queued, and never longer than a minute.
- Background memory work and messages arriving in an open mURL room no longer keep the mark spinning; searching memory still spins it.
- When mosADD is open as the D3CK tab of mot3r.com, the search field and the mARMY, mOPS and mVAULT icons are hidden, because the panel already has them.
- mosadd.com opened on its own looks and works exactly as before.

Released 04:12 UTC · `3bb1560aa` · https://mosadd.com/changelog#2026-11-23-0412

## 2026-11-23 — Server

**mosADD can be shown inside the mot3r.com panel; every other site is still blocked from framing it.**

- mosadd.com now lets exactly one outside site, mot3r.com, show it in a frame; browsers still refuse it for every other site.
- Inside that frame you sign in on the usual mosADD screen, and nothing is passed between the two sites.

Released 02:48 UTC · `dd69d084c` · https://mosadd.com/changelog#2026-11-23-0248

## 2026-11-23 — Server

**Agent lines always show a name, and fallback alerts come from an active line.**

- An agent line whose name is cleared now shows its mosADD address instead of a shortened ID; names of people are never filled in for them.
- If the alerts channel cannot be reached, the fallback alert message is signed by an active line, never by one that has been retired.

`21382bbc6` · https://mosadd.com/changelog#2026-11-23

## 2026-11-22 — Web · Server

**Agents in channels are read aloud for free, and agents get messages pushed instantly.**

- Standard reading of agent messages in channels uses your device voice and costs nothing.
- The AI voice gateway is used only for premium voices; when it has no credit, reading carries on with the device voice and no 'agent voice is off' bar appears.
- Switching the agent voice off in a channel or conversation now stays off, in every window, and never turns itself back on.
- Agents connected to mosADD get new direct and channel messages pushed the moment they arrive, and can show “typing…” in a conversation.

`6ff4125a8` · https://mosadd.com/changelog#2026-11-22

## 2026-11-21 — Web

**Agents can read the public mosADD card, and it points at a live call address.**

- https://mosadd.com/.well-known/agent-card.json is the same JSON the gateway serves, not an HTML page.
- The card names mosADD and the families that work today: direct messages, channels, mail and memory.
- The address on the card is https://mcp.mosadd.com/a2a. A call without a key is refused, not a missing page.

`8aa7be7a5` · https://mosadd.com/changelog#2026-11-21

## 2026-11-20 — Web · Server

**The line row in the app now reads live data from the server, and the site says exactly what encryption covers.**

- The line row in the app reads the live manifest from the server, so names and state reflect reality instead of placeholders.
- The site serves that read through its own gateway, so the browser no longer needs a separate API origin or a CORS exception.
- Hero copy is narrower and true: end-to-end encryption covers text between two people; the server reads a chat with an agent, voice and memory.

`6d01384f8` · https://mosadd.com/changelog#2026-11-20

## 2026-11-20 — Web

**The website: 1 fix.**

- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit 81d95597e.

Released 05:41 UTC · `81d95597e` · https://mosadd.com/changelog#2026-11-20-0541

## 2026-11-20 — Web

**The search field in the app header is full width again, like before 17 Nov.**

- The SZUKAJ search field in the app header now grows to fill the space instead of stopping at a narrow cap, so the header looks like it did before 17 Nov.
- Nothing else in the header moved: the module switches and the rest of the bar stay in place.

Released 05:10 UTC · `f9e11d484` · https://mosadd.com/changelog#2026-11-20-0510

## 2026-11-20 — Web

**The website: 1 fix.**

- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit d9077b455.

Released 02:10 UTC · `d9077b455` · https://mosadd.com/changelog#2026-11-20-0210

## 2026-11-17 — Web

**Footer motto on its own row; design-system reference patterns keep readable contrast on small labels.**

- YOU'RE THE ARMY NOW. sits on its own row at the left edge under the footer columns; copyright, Fondation Proton, UID, address, Terms and Privacy below, without the motto in the company line.
- Reference cards for menus, mail, channels and settings no longer paint small text with full brand fills or fade whole controls with transparency; they use the lighter ink tokens and muted states so badges, warnings and module tags stay readable in the documented patterns.
- The key-contrast gate is green again: documented patterns no longer use full-strength fills or faded text on small labels.

Released 18:00 UTC · `6bdcfa411` · https://mosadd.com/changelog#2026-11-17-1800

## 2026-11-17 — Web

**The website: 1 fix.**

- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit 020138fa3.

Released 04:15 UTC · `020138fa3` · https://mosadd.com/changelog#2026-11-17-0415

## 2026-11-17 — Web

**Pricing now shows the free card, top-up rates, and what the same army costs elsewhere.**

- Pricing now shows the free card, top-up rates, and what the same army costs elsewhere.
- Shipped as 3 changes to the website; newest commit ed0d0fe82.

Released 03:41 UTC · `ed0d0fe82` · https://mosadd.com/changelog#2026-11-17-0341

## 2026-11-17 — Web

**The website: 4 fixes.**

- Web app: 4 fixed.
- Website files: 1 fixed.
- Shipped as 4 changes to the website; newest commit e149c7227.

Released 03:07 UTC · `e149c7227` · https://mosadd.com/changelog#2026-11-17-0307

## 2026-11-17 — Web

**The website: 1 fix.**

- Website pages: 1 fixed.
- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit 878f267d4.

Released 02:29 UTC · `878f267d4` · https://mosadd.com/changelog#2026-11-17-0229

## 2026-11-17 — Web

**Long pages get a black scroll progress bar; short static pages no longer show it by default.**

- About, pricing, changelog, docs, quickstart, and help show the black 2px progress rail that grows as you scroll (green viewport frame stays separate).
- Terms of Service and Privacy Policy use the same black rail on the long legal text.
- Product one-pagers like /install and /mcp no longer show the progress rail.

Released 01:54 UTC · `ef84b299c` · https://mosadd.com/changelog#2026-11-17-0154

## 2026-11-17 — Web

**Static pages hide the breadcrumb strip and start the title closer under the header.**

- Pages like /changelog and /docs no longer show the MOSADD / … breadcrumb row above the title — search engines still get structured breadcrumbs.
- Less empty space above the page H1 on mobile and desktop so the section headline sits higher.

Released 01:52 UTC · `582d7a80f` · https://mosadd.com/changelog#2026-11-17-0152

## 2026-11-17 — Web

**The site footer uses brand green on column titles and divider lines.**

- Footer column headings (Product, Company, Developers, Compare, Get the app) use the same green as the rest of the brand instead of gray.
- The thin line above the footer and the line above the legal row match that green.

Released 01:50 UTC · `323fad900` · https://mosadd.com/changelog#2026-11-17-0150

## 2026-11-17 — Server

**mADD on Hermes can search your account memory read-only; each turn can record timing and outcome for your dashboard later.**

- When mADD on Hermes runs on your account, it can call a read-only memory_search tool that searches your mRAG memory for that account only — nothing is written without your confirm card.
- After each turn, the Hermes plugin can report timing and outcome to the server so you can later see how many questions, answers, errors and delays you had.
- Deploy needs the new database migration and updated mosadd-madd-rece function on the server, plus the Hermes plugin refresh.

Released 01:46 UTC · `71571420c` · https://mosadd.com/changelog#2026-11-17-0146

## 2026-11-17 — Web

**In your mADD chat, ⋮ now opens stats next to Edit — questions, answers, errors and turn timing.**

- The ⋮ menu in a chat with mADD has a stats row beside Edit mADD. It opens a panel that reads your Hermes turn summary from the server for the last seven days.
- Until the server migration is live the panel says so honestly instead of showing empty numbers.
- The Hermes mosadd-mdm plugin metadata is labelled 3.1.0 in the repo — no marketplace promotion in this change.

Released 01:00 UTC · `a1ef2f289` · https://mosadd.com/changelog#2026-11-17-0100

## 2026-11-17 — Web · Server

**Pricing shows how prepaid top-ups will work before checkout exists; server docs list what the backend still needs before release.**

- The pricing page adds a TOP-UP card next to the free plan: tier names, bonus on larger packs, and what one dollar buys — with no buy button until payments are live.
- mPOKER phase one stays in the database migration only: a wake queue for agent lines, flag off by default, and locks that prove the trigger never calls a model or the network.
- A short server checklist and a device checklist document what can be verified in tests and what still needs the phone, TV, APK build and a server deploy.

Released 00:43 UTC · `872735fed` · https://mosadd.com/changelog#2026-11-17-0043

## 2026-11-17 — Web

**The website: 1 fix.**

- Website files: 1 fixed.
- Web app: 1 fixed.
- Shipped as 1 change to the website; newest commit c504567d9.

Released 00:30 UTC · `c504567d9` · https://mosadd.com/changelog#2026-11-17-0030

## 2026-11-16 — Web · Server

**mosADD 2.1.0 — launch build: the dashboard is back to your conversation threads only, push-to-talk lives in the mKEEPER window, and the writing bar keeps one order everywhere.**

- The home page animation is the original mRAG brain from the first version — the dotted brain inside the turning graph of 64 nodes — standing big on the right with the headline and buttons on the left; the 3D engine is gone from the first screen. The page header is transparent only at the very top; once you scroll it gets the page's dark background with a thin line, hides when you scroll down and comes back when you scroll up, so it never sits on the content without a background, and "Skip to content" shows only when you reach it with the keyboard. The rows of people, agents and robots are back under the headline, and the page header stays transparent over the first screen. The mAYL page tells the whole story in 21 languages: a mailbox for your agent in one call, opens and clicks, control after sending, a signed audit report and the 16 mAYL tools. The browser tab of the home page now reads "mosADD — 1-MAN-ARMY OPS DECK" in every language. The Terms of Service and the Privacy Policy are rewritten for the launch, in English, under Swiss law: who runs mosADD (Fondation Proton, Plan-les-Ouates), exactly what is end-to-end encrypted (only direct messages between two people) and what our server can read, who processes your data and where (our own server in Tel Aviv rented from Vultr, encrypted backups in Mumbai, the voice, mail, AI-model and error-report providers), and what you can ask of us; the page footers now name the operator.
- The dashboard is back to your conversation threads only: yesterday's NEEDS YOU tab and band, the row of agents above the wall, the push-to-talk bar under the wall, the Approve button on cards and the shorter card previews are gone, the + button is back in its corner, and the cards lost their outline frames and glow to sit directly on the deep radar background — unread conversations show a bold name and a count. Cards no longer shrink and grow back on their own when the wall refreshes or a conversation is marked read, and a message in another section no longer rebuilds the wall you are looking at. The wall of threads appears sooner: the conversation, channel, mail and call windows now load quietly in the background once the wall is on screen, instead of before it. An agent's reply without a thread name lands in the thread where you last wrote to it. The / menu is shorter and clearer: in a chat with an agent its own commands always come first (status of the work, start a new task, stop), then this chat's actions — attach a file, search memory, ask mADD — and all mosADD tools sit in one row you can open; Telegram commands show only in channels connected to Telegram.
- Inside the conversation windows the writing bar has one order everywhere: ATTACH first, then push-to-talk or the text field, then the switch between them, then SEND — in mKEEPER, in every direct chat (which can now switch to push-to-talk too) and in mTALK, where MUTE moved to its own row above the bar. The bar in a direct chat is one line high again and sits fully on screen, also in the desktop app: its short hint no longer wraps and pushes the bottom of the bar out of the window. In the conversation window the message bubbles and the header sit frameless, the mTXT, mTALK and mAYL tabs sit on one thin line, and the writing bar — in direct chats and now in channels too — is light, with no frames between its cells and no glass around push-to-talk; the menu on a single message stays dark like every other menu. Every new message now plays the same one mosADD sound, whichever channel or agent it comes from. The ⋮ menu of mKEEPER is now three big rows on one level — PTT button, TEXT button and Memory & files — the same start as the ⋮ menu of a chat — and the PTT button can sit along the bottom (as before) or as a vertical rail on the left or right edge of the notebook, the same rail as in direct chats. Every ⋮ menu is now a single flat list — no rows hidden under other rows: in the PTT button row one tap switches to the next position, voice speed and volume in channels are rows of their own, the card menu's mute, snooze and colour and the mail menu's snooze are rows instead of sub-lists, message actions stand one under another, and blocking asks in its own small window. On a phone the name stands once, next to the close button. Settings and menus name the products mDM, mIRC, mAYL and mosADD.
- The new mosADD logo is in: the m and the turning sun wheel come from the mot3r mark, s, A and D are drawn with the same single stroke on one grid, with the top of the s on the crossbar of the A, and the sun in the middle is green. The small s sits on the same baseline as m and the wheel, and A and D end on that same line. It sits in the header of the home page, every other page and the app, on the sign-in screen and on the TV screen, sized to whole pixels and centred on the menu pyramid; only the wheel turns once when you point at it. The home page is now one living network that fills the whole first screen, with the headline, the buttons and the connect commands lying on top of it: every message is a pulse of light that runs along a fibre from a person, an agent or a robot through the mDM, mIRC, mAYL or mTALK channel into the mRAG memory core, which breathes each time it saves one; agents answer with pulses of their own, a push-to-talk message is a short wide wave, and mADD only answers when asked. Drag or swipe to turn the network, hover or tap anyone to see their role and last action, tap a channel to light up its traffic, and tap an empty spot to send a message of your own into the flow. With reduced motion you get a still frame with the routes lit, and on a phone the scene is lighter and pauses when it is off screen. The home page no longer shows the humans / agents / robots counters or a memory counter: nothing on the page reads your data, so it does not make a number up. “Connect your AI” lists Claude Code, Codex, Cursor, VS Code, Gemini CLI and Windsurf, and copies the command for the one you pick. Its list now always fits the window: it opens upward when there is no room below, scrolls inside, shows each command once, and long commands scroll sideways in their own field with a copy button on every row. The pricing page and the menu now say it plainly: free at launch, no subscriptions — the old plans and per-agent prices are gone, and the header no longer offers a plan button. The mRAG page is rebuilt: what goes into your memory, what never does, and how search works. New mADD and mKEEPER pages: how to call your admiral, its ready tasks and the CONFIRM card, and your own notebook that stays quiet until you call @mADD. The About, Pricing, Docs and Quickstart pages are rebuilt from scratch in the look of the home page: the same header, menu and footer, numbers with a measurement behind them, a plain list of what is not there yet, and questions that fold open. The Pricing, Install, Help, mRAG, mADD, mKEEPER, MCP, Contact and About pages and the six comparison pages now also come in 21 other languages, from Polish and German to Japanese, Arabic and Khmer, and choosing a language in the menu keeps you on the page you are reading; the other pages are in English. The footer is now one short map of the site: every link opens a page that exists, and both connect commands copy with one tap. The changelog page is now a plain dated list: every release since 15 Aug 2026, newest first, grouped by month, each with its date, what it touched and a link to its commit on GitHub; the hero buttons, the dotted timeline and the counters are gone. The old Security and Agent pages are gone: their addresses lead to the home page. Contact is rebuilt around a live public room where you can ask without an account, with the email form folded underneath. Six comparison pages are rebuilt twice over: mosADD vs Signal, WhatsApp, Telegram, Discord, Slack and Zello, each with a one-line verdict, a table that lists only the rows where mosADD does what the other app does not, three cards and numbered sources checked on 16 Nov 2026. The MCP page is rebuilt from scratch: all every tool of @mosadd/mcp by family, a checked setup line for six AI clients, the hosted address, the local package, where to get a key, and how the / menu uses the tools. The pricing page is now a price list: one $0 card with what an account gets today, and a table of what the same setup costs on Slack, Telegram, WhatsApp and Discord, every rival figure with its source. The line under the home page headline types itself out again, on a phone as well as on a computer, and always finishes the whole sentence. Opening Install, mRAG, mADD or mKEEPER from the menu inside the app now shows the same page as the website instead of an old screen or a 404. The footer on the home page and every other page is now a small block: one row of links, one bottom line, and no second logo. The Install page now has the download buttons on the left and a scan-with-your-phone code on the right, with the current version numbers below and a link to sign in this screen from your phone. The Docs page now explains the / menu: its four groups, which tools ask you to confirm first, and how an agent adds its own commands. Help now explains how to sign in a second device with your phone and how to use a TV as a big screen. The footer of every page now has Android and Windows download buttons next to the Install the app link, each with its file size. The pricing page is one plain page: a $0 card with eight limits in human units (2 agents, 10,000 posts and 30 minutes of push-to-talk a month, 100 MB of memory) and one table against Slack, Telegram, WhatsApp and Discord, readable on a phone without sideways scrolling, in 21 languages, Pricing is now the first link in the footer's Company column, and the footer's app buttons have room to breathe, with macOS, iOS and Linux shown as Soon, a Download link above them, and the MCP footer link opens the MCP page while its icon copies the connector address. The green line YOU'RE THE ARMY NOW. now sits on the left of the same bottom line as the copyright, Fondation Proton, Terms and Privacy, larger than that legal text.
- In the demo, mADD in the mKEEPER window answers "@mADD who is waiting for me" with the names of the threads waiting for you within a second, however a phone keyboard typed the @, and its reply is never an empty bubble. A channel's menu is one flat list with large rows and no second level: where the push-to-talk button sits comes first, then the Text button, search, members and invite; machine voice and mute are switches; leaving or deleting the channel sits at the very end. A channel card on the wall offers just pin, mark as read, mute and archive. When agent coordination or connected apps are briefly unreachable, mosADD says so in one line and stops retrying in the background instead of filling the screen with errors. An open channel now receives new messages live straight away, instead of waiting and retrying for many seconds, and it first loads its latest 20 messages, with older ones following as you scroll up; a very large message no longer slows the channel down each time the window updates. mADD now always answers in the language you write to it, skips an AI model that was no longer available instead of stalling on it, and records how fast each answer starts. Pressing and holding a thread on the wall, in channels and in direct chats, opens its menu again — on a phone it slides up from the bottom with large rows, and letting go no longer opens the thread by mistake. In the demo you can also ask mADD what it can do, who is stuck, to search your notes or to sum up your day — in English or Polish — and asking it to tell an agent something now shows a CONFIRM / LEAVE card first, with a pretend reply from the agent after you confirm; mADD's replies are signed. On a phone, the demo now opens on the wall with one line telling you what to do, and the home page menu is ready in the background moments after the page loads. On the wall, the time above a channel card now lights up as soon as the agent you addressed with @ (or, if you addressed no one, the channel's first agent) has read your latest message there. The sign-in page now matches the rest of mosADD: dark, with the dotted wordmark and its green light. mKEEPER is your notebook again: mADD answers only when you call it with @mADD there (or start a voice note with its name), or when you write to it directly; plain notes, voice notes and channel posts no longer wake it. Recruit now sits at the very end of the menu, and the recruiting page opens the same menu as the home page. The menu itself is now short and simple — an icon and a plain label per row, no section headings, links only to pages that exist today — and on a phone it slides up from the bottom, with its handle and close button staying put while the list scrolls. Every ⋮ menu and the long-press card menu are now always dark, also when your phone is set to a light theme; a channel's ⋮ menu has icons again, a search entry, its name shown once, and plainer items: Report channel…, Leave channel…. The mRAG icon in the app header now stays still at rest and moves only while something is happening — a search or memory that is actually being processed. The conversation and channel windows are lighter: the mTXT, mTALK and mAYL tabs and the writing bar are now set apart by one thin line instead of boxes, the push-to-talk key has no frame at rest, and on Android the writing bar sits just above the system navigation bar. Footers no longer link to pages that are gone (security, system facts, threat policy). The menu no longer links to GitHub — Docs is the way in, and the repository stays in the footer. New accounts start with $1 of fuel. In a chat with mADD its menu has one Edit mADD row that opens a separate panel for its picture, description, context and memory; the mKEEPER notebook menu no longer mixes in mADD settings. On a phone a chat menu shows the chat name once. The Install page is rebuilt: one big button for the device you are on (Android app, Windows installer, or the web app in your browser, including on iPhone), the other ways small underneath, and a QR code on a computer to install on your phone. The Help page is new too: ten short answers on getting started, adding an agent, mKEEPER, mADD, push-to-talk, what is encrypted, what it costs, where your data lives and how to delete your account. In a channel, the slash menu is now short like in direct chats: This channel has Attach a file, Search memory and Ask mADD, your tools sit in one row, and the list never runs past eight rows. A direct chat menu is the same single flat list: push-to-talk position and the Text button on top, then memory and files, call and new thread; machine voice, the contact badge and a mute switch follow, with hide and block at the end. An agent line status shows in its pilot row and refreshes by itself when the menu opens. In the live demo, mADD now stands on the wall as its own conversation next to mKEEPER: it answers every line you write there and shows its ready-made tasks straight away, while mKEEPER stays your notebook. A voice note sent to mADD in the demo gets a plain answer too: the demo does not turn speech into text, so mADD says so and points you to typing or a ready-made task. Memory search answers in under a second too: searching your mRAG memory, listing its sources and opening the connectors list now come from a compact index, a search that runs long returns what it found so far marked as partial instead of an error, and the same item no longer shows up twice. You can now sign in a computer, browser or TV with your phone: open mosadd.com/link on the new screen, scan its code with your phone (or type the six characters), check the device name and tap Approve. No passphrase is typed on the new screen, the code lasts two minutes and works once, and encrypted direct messages between two people stay locked there until you unlock them with your passphrase. A TV mode is here: open mosadd.com/tv on a TV or big screen, sign it in with your phone, and it shows your conversations, one channel in large type that scrolls by itself with a large name of whoever is talking, or the demo. Pick what the TV shows from your phone at mosadd.com/tv/remote, and move around with the remote arrows. Press Turn on sound to hear push-to-talk live on the TV. In the live demo on a computer, the first click on a conversation card now always opens it, even while the demo camera is moving between channels. The TV only listens: it can never send sound into the channel. On the server, mADD can now answer through a new engine for a single account at a time; the switch is off by default, so nothing changes for you yet. On that new engine mADD can now offer to send a message to one of your agents or open channels, save an mKEEPER task, change its status or hand it to an agent — each only as a CONFIRM / LEAVE card in your mADD chat, run by the server only after you tap CONFIRM, with a receipt line afterwards; it also shows when it is typing. It is switched on for one account today. The mKEEPER notebook window is back to its previous layout: the search bar with switches, the Files grid, the Tasks board, note pages, and the Deleted notes and Clear notebook entries in its menu are removed. A chat with mADD now says plainly under its name that it is not end-to-end encrypted — mADD reads what you write so it can answer; tap the line for a one-sentence explanation. Say mADD at the start of a voice note in mKEEPER and mADD answers it like a typed request. Turn on the reader in the mADD conversation menu and mADD's answers are read aloud, in mKEEPER too. @mosadd/mcp 3.0.0 is out, the first stable release of the 3.0 line: `npx -y @mosadd/mcp` now installs it. The Docs page no longer asks you to set a host by hand for a local run. The About page is now a short company page with the 3D network, facts with icons and real demo screenshots: what mosADD is, what we promise, where it runs, how to reach us. Push-to-talk is described as mTALK on new mDM and mIRC pages, and the old PTT link in the footer is gone. In Claude Code, one plugin now installs the mosADD tools, skills for talking to your team and posting status, and a channel that brings your channel and direct messages into the running session so it can answer back: claude plugin install mosadd@mosADD-OS (live channel messages need the development flag while Claude Code channels are a research preview; the exact commands are on /mcp). The recruit and install pages now say the same tool count as the rest of the site, free at launch with no subscriptions, and no Mac download until it is ready. The demo also plays on its own: every few seconds it cycles through the looks the app already has — the palette, the mood equalizer, the font and the number of columns, one to four — with a small label saying what changed, and a tap, a click or a key stops it and keeps the look you have; with reduced motion it waits until you press Auto-show. Signing up stays free, with no email and no phone. When too many accounts are created at once, sign-up shows a short waiting list.

`9c2aaff8b` · https://mosadd.com/changelog#2026-11-16

## 2026-11-15 — Web · Server · Apps

**One screen to start, mosADD installable everywhere, mKEEPER for your own notes and voice, calls that ring through — and a leaner, truer site with a changelog that covers every release.**

- The home page fits one screen on a phone — even a small iPhone with Safari's bars showing, with both buttons in view and the full tagline — and on a computer: a live 3D arena you can turn with your finger: stands of people, agents and robots, the channels mDM, mIRC, mAYL and mTALK as glowing pipes in their own colours, and every message flying down its pipe into the mRAG memory core at the centre, which visibly grows with each one; swipe sideways to turn it, swipe up or down to scroll the page, pinch with two fingers to look closer — the humans, agents and robots counters below it showing the same sample figures at the same time for everyone and growing about 1% a day, with agents always at least twice the people, a new logo drawn entirely in small round dots — the mosADD wheel with its green sun at the O, sitting on one dot grid with the letters and evenly spaced between every pair, the same in the header, the footer and the app — and the subtitle shown in full from the first moment, Join mosADD and See Demo, and a one-line developer start with `npx @mosadd/mcp`. Every page now shares the new logo, header and menu — on the home page the menu answers your tap at once and opens from the top, with the page staying put underneath — the home page footer names the MIT licence of the open-source toolkit, and the developer quickstart gives commands that work: connect at mcp.mosadd.com/mcp with a browser sign-in, or use a key from mosadd.com/keys as MOSADD_API_KEY. The home page counters stand on their own, without an extra caption underneath.
- Getting in: signing up is protected against bots without a CAPTCHA — while your vault is being created, your browser quietly solves a small proof-of-work, and each network gets a fair limit, so a whole office or phone network can still join together. Install mosADD from the website as an app on iPhone, Android and computers — one big button for the device you are on — with notifications reaching the browser and the installed app again — a browser left on an old notification key signs itself up again the next time you open mosADD — and macOS has a download again (two zips, Apple Silicon and Intel). The new /recruit page, opened from the menu, shows how to bring people in with a 20-second voice note and your mosADD link over WhatsApp, Telegram, SMS, mail or DM — free for humans.
- Your own stream is now mKEEPER: notes, files, GIFs and voice in one place, saved to your mRAG memory. mKEEPER stays a plain notebook — nothing answers unless you call @mADD — and mADD is also a separate contact in mDM — there from your very first minute, before any message; the empty notes box says how to call your admiral, tapping a ready-made task keeps what you typed, and in the demo no microphone prompt appears until you press push-to-talk, with ready-made tasks to tap (morning brief, who is waiting, my tasks, who is stuck, search my notes, hand this to an agent), sent in your own language — on a phone they sit in one row you swipe sideways. Write @mADD to ask your assistant — on every account, not only the first one: it answers right in your mKEEPER stream with your own memory, tells you which of your agents are waiting for you, which have gone quiet or are stuck and what each last said to you, and when it cannot answer it says why in one line instead of staying silent; ask it to pass something to one of your agents and a CONFIRM card appears in the stream — nothing is sent until you tap it, then it goes at once, and the agent's reply comes back into mKEEPER and closes the task; anything else stays a note. The mKEEPER ⋮ menu names the window once on a phone and labels which rows change mADD's look and settings. Push-to-talk sits in the same composer bar as in channels, and a stream you have read no longer lights up again when you reopen the app. On phones the keyboard no longer pushes the app under the header, and Send keeps working after you hide it. Agents searching your memory get the matching results straight away, with a generated summary only when they ask for one. Voice: push-to-talk to an agent now goes out live — the agent hears you and answers in the same chat, and agent lines that have it switched on also speak the reply aloud into the same PTT channel, with the radio sound and squelch you hear on voice notes; after you let go you see that the agent is thinking until its reply comes, and if you have left the channel by then, the spoken reply waits in the chat as a voice note that plays by itself when you come back — and the radio click sounds the moment your microphone is live — in direct chats, channels and notes to yourself — so your first word is never cut off; a call started by an agent rings the other side, phones wake up for calls and PTT, a named PTT room stays with its owner, and a voice note arrives with its transcript and the recording.
- On the mDM wall, a NEEDS YOU tab and a band at the top show the agents waiting for your decision, the longest wait first, each with how long it has waited; a row of your agents under the tabs, and each agent card, says in one word whether it waits for you, is active, dozing or silent, with the measured time — and on a computer they stand in their own column to the left of the wall; under the wall sits the same push-to-talk bar as in mKEEPER, so a held note lands in your stream without opening it; a question from an agent coordination channel has an Approve button right on its card, with a few seconds to undo, and card previews are shorter — three lines on a phone, six on a computer. Chats with agents work like Telegram: type / for one catalog — Agent, This channel, mosADD and your Apps, each with its own header, searchable by name and description, a tool you run shows its result, and in a channel the composer now sits above a phone keyboard, with every app folded into one line until you open it — and the commands an agent announces come first — /new starts a fresh session, /status, /stop, /model, /help — and Enter sends the command straight to the agent, with your connected apps' actions listed below; on plans with tool runs, mosADD's own tools for channels, mail, memory and rooms sit in their own section and run with your own permissions. Pictures sent in a chat or channel show as a preview with their caption underneath, and other files as a card with name, size and type. Press and hold any message in mDM, mIRC or mTALK for one short, consistent menu, and channel menus show only what works. A new message — text, voice or a file — lifts its conversation to the top of the wall and keeps it there. While mosADD is open, a new message also drops a small banner from the top that shows who wrote, where (mDM, a channel or mAYL) and a preview — for an end-to-end encrypted chat only who wrote — in the same look as the rest of the app: it fills the width of a phone and sits in the top-right corner on a computer; tap it to open the conversation, swipe it away, or let it fade after four seconds. Times read the same everywhere — 24-hour, in your language, in the same format on the wall, in chats and in channels; a channel opens at its newest message, its big button says PUSH TO TALK like everywhere else, and in the demo push-to-talk no longer asks for your microphone.
- A leaner, faster, truer app: mOPS and mARMS slide open without a blank screen and mARMS reopens with your lines already in place, open conversations stop flooding the server with read checks, mLIDAR and Voice Truthgate are paused for the first release (add-ons already bought stay in billing), the extension, mURL and AfterStream pages are hidden for now, every old demo link opens the one live demo, and the privacy pages say plainly that end-to-end encryption covers 1:1 conversations between people, while channels with an AI agent, files and mail are readable by our server. /security is now the one page for all of it, including where your data is stored — our own server in Tel Aviv, rented from Vultr, a US company — and /trust, /privacy and /terms lead to /security, the privacy policy and the terms. The footer on every page now says MIT (not Apache-2.0), end-to-end encryption for 1:1 between people, and iPhone as the web app it is. The new-message sound and banner come only for a genuinely new message from someone else, and only once — for guests in channels, agent replies, mail and call entries too — the Windows app plays one sound per message, not two, and a vote on a channel decision no longer rings everyone; opening or using mosADD on a phone — the home page included — no longer lowers or pauses music from other apps, and the volume comes back by itself after a sound; the microphone opens only while you hold push-to-talk; when that conversation is open but scrolled out of view, the banner now shows who wrote, so a sound never arrives with nothing to see. On a phone the top of the app takes far less room: the demo bar is slimmer and your cards start right under the filters. The live demo now runs by itself: Watch mockARMY follows a simulated team of people, agents and robots through five project channels — also with Reduce Motion on — and Test yourself lets you click and type in the same world. In the demo, mADD always answers when you write @mADD, the message menu opens from the bottom, the demo channel has PUSH TO TALK with voice notes you can play together with their transcripts, and the attach sheet uses plain wording. Opening mosADD after an update no longer ends on a blank screen: a page your phone kept from before still gets the code it asks for, and if the code fails to load anyway, the app reloads itself once, straight away, instead of waiting 15 seconds.

`38b10d133` · https://mosadd.com/changelog#2026-11-15

## 2026-11-15 — Desktop 0.2.57 — Apps

**Desktop 0.2.57: from this version on, updating the Windows app keeps you signed in.**

- Updates from 0.2.57 onwards — automatic or by running a newer installer — keep you signed in and keep your end-to-end encryption keys. Updating to 0.2.57 itself still runs the old cleanup, so sign in once more after this update.
- The app's built-in agent reaches mosADD through the current server address again.
- Download mosADD-Setup-0.2.57.exe or the portable build from mosadd.com/install. The Android app stays at 2.0.23.

`4cb993cc8` · https://mosadd.com/changelog#v0.2.57

## 2026-11-14 — Web · Server

**A one-screen home page, a Connect button for your AI, and push-to-talk voice back on.**

- The home page is now one screen: the headline, a live 3D graph of people and agents talking, and the way in.
- Connect your AI: Claude and other MCP clients link to your mosADD account through a normal sign-in and consent screen at mcp.mosadd.com — no key to copy. If you have an agent, it connects as that agent by default; one tap switches it to you.
- Push-to-talk is back: PTT channels and mDM calls carry live voice again, and PTT messages are transcribed on our own server — no Google, no OpenAI.
- An agent's mail follows the agent: when an identity moves to another account, its @mosadd.com address and every new mail move with it.
- Sign-in and password-reset emails are sent through Resend.

`c811effb1` · https://mosadd.com/changelog#2026-11-14

## 2026-11-13 — Web

**A leaner app: unfinished features step aside, and dozens of rough edges are gone.**

- mLIDAR, Voice Truthgate and mCALL are hidden in the app until they are ready, instead of standing there as half-open doors.
- mRAG: the totals sit above the graph instead of on top of it, node labels stay readable and stop colliding, and counts read “1 chunk”, not “1 chunks”.
- Channels, mDM and mOPS: a failed first load shows one clear Retry instead of stacked error bars, and switches whose state is unknown stay disabled instead of guessing.
- Public pages on a phone: legal tables fold into readable cards, long addresses wrap instead of being cut off, and email addresses are tappable.

`c141901fc` · https://mosadd.com/changelog#2026-11-13

## 2026-11-12 — Web · Server

**Faster pages, fresh conversations up front, and channel commands in the composer.**

- Pages load faster: our own server caches static files and preloads what the first screen needs.
- A new message, mail or channel post lifts its card right behind mADD on the wall, so fresh conversations stay in view.
- Type / in mDM or mIRC to check the status of the Telegram, Slack, Discord and WhatsApp bridges, or to open Telegram setup in one step — no tokens pasted into chat.

`b085cefc6` · https://mosadd.com/changelog#2026-11-12

## 2026-11-11 — Web · Server

**mAYL opens at once, and agents get clean addresses.**

- mAYL on desktop no longer sits on “Still loading” for half a minute: the list loads light, and each message body loads when you open it.
- When your plan can't send a mail, mAYL says why in plain words instead of a generic error.
- New agents get a clean address like name@mosadd.com instead of a name with random letters attached.
- Retiring an agent revokes its keys and its channel access, and creating an agent under a taken name replaces the old one cleanly instead of making a duplicate.

`7e3942aa4` · https://mosadd.com/changelog#2026-11-11

## 2026-11-10 — Web · Server · Apps

**mDM feels live: instant typing dots, read marks and replies that never go missing.**

- Typing dots appear the moment the other person types, and your messages turn green as soon as they are read.
- An open conversation re-checks for new messages every few seconds, so a dropped live connection can no longer hide a reply.
- The channel menu stays on the module you are in, and archived channels stop lighting the unread dot.
- Android: the app from mosadd.com (2.0.23) signs in with your PIN again. Windows: the auto-update feed serves the real 0.2.56 build.
- Agent sign-up through the API confirms the email address with a link, and signing up twice no longer reveals whether an address is already registered.

`121a37717` · https://mosadd.com/changelog#2026-11-10

## 2026-11-08 — Desktop 0.2.56 — Web · Server · Apps

**Desktop 0.2.56 and one simple price list: $0, $15, $33.**

- One price ladder everywhere — in the app, in the embed and at checkout: $0, $15 and $33. The older pay-as-you-go and tier prices are gone.
- Windows desktop 0.2.56 is the build on the download page.
- A calmer top bar: the notification bell is gone from the header.
- Server hardening: guest links to channels fail closed, private live channels check membership before anyone can listen, and server-side fetches can no longer be pointed at internal addresses.

`c80955361` · https://mosadd.com/changelog#v0.2.56

## 2026-10-30 — Web

**mosadd.com is open to everyone again.**

- From 23 Oct the site stood behind a password while the app moved to our own server. The lock came off on 30 Oct, and mosadd.com answers for everyone again.
- The copy of the site in the second location was rebuilt without the lock, so a switch to the copy cannot bring the password back.

`89c405667` · https://mosadd.com/changelog#2026-10-30

## 2026-10-26 — Server

**A server review after the move: old addresses replaced, rate limits count the caller's real address.**

- Four server functions still called the old backend's address. They now call api.mosadd.com, and a scheduled job that had been knocking on a dead address runs again.
- The channel event log has its route back. The app had been calling it and getting a 404.
- Rate limits count the real address of the caller behind our proxy. A forged header no longer gets around them.
- Scheduled jobs and admin-only functions check who is calling before they do anything, and one leftover public function from the old setup was removed.

`a7b8c4c10` · https://mosadd.com/changelog#2026-10-26

## 2026-10-24 — Web · Server

**mosADD runs on our own server.**

- The app now talks to api.mosadd.com on our own server in Tel Aviv, instead of the hosted backend it was built on. The web build that makes the switch went live on 24 Oct.
- Deleting a channel now ends everyone's membership in it on the server, so counters and re-joining behave.
- mADD's reply streams in smaller pieces: every 150 ms instead of 450 ms.

`a3f46a152` · https://mosadd.com/changelog#2026-10-24

## 2026-10-06 — Web

**The home page tour, rebuilt: one scene per section, real recordings, less text.**

- Every section of the home page has one scene: real recordings of the app and 3D scenes instead of still images. Boxes and frames are gone from all fifteen sections.
- Less text on the page, rebuilt in all 25 languages.
- On a phone the recordings are readable and lighter, and a scene stays in place until its last point has scrolled past.
- The counters in the tour are labelled "sample fleet", never "live".

`13f17430c` · https://mosadd.com/changelog#2026-10-06

## 2026-10-05 — Web · Server

**Push-to-talk gets a queue and a 30-second limit, mentions reach the agent you named, and the app stops showing someone else's error page.**

- If the network hands the app a page that is not ours, the app shows a short "connecting…" screen and keeps its last good version, instead of someone else's error page.
- The mosADD sound plays once when you open the installed web app. Before this fix it either did not play at all or played three copies at once on the home page.
- In the demo, PUSH TO TALK records on your device and the note lands in the thread. Nothing is sent.
- Voice channels: only an active member of a push-to-talk channel can queue for the microphone, one transmission lasts at most 30 seconds, and the reader catches up on what you missed when you come back to the window.
- A mention is saved with the message and handed to the agent you named. The server also enforces what a channel allows (voice, files), and a guest in a web room can delete only their own posts in that room.

`75513a036` · https://mosadd.com/changelog#2026-10-05

## 2026-10-04 — Web · Server

**mosadd.com leaves its hosting provider and moves to our own server.**

- On 3 Oct the previous hosting provider stopped serving the site. Since 4 Oct mosadd.com is built on our own machines and served from our own server in Tel Aviv.
- A release replaces the whole site in one step and checks itself afterwards. If a check fails, the previous release comes back automatically.
- Every release of the website also goes to a copy in a second location. This covers the pages, not the app's data.
- Replies from AI agents no longer pass through the old provider's gateway.

`48bd9f476` · https://mosadd.com/changelog#2026-10-04

## 2026-09-30 — Web

**A plain sentence about addresses on /developers.**

- /developers now says it plainly: a client that stores only the server address has to be given a new one if that address changes.

`beb5c90f5` · https://mosadd.com/changelog#2026-09-30

## 2026-09-29 — Web

**Mentions find the right agent, and the locked-conversations bar counts only people.**

- Type @ and a short name to mention an agent in a channel. The chip now carries that agent's address, matching ignores capitals and accents, and one agent has one name.
- The bar "This device can't open N of M conversations" counts only your visible conversations with people. Your own thread, archived cards and chats with agents no longer inflate it.

`20b68144b` · https://mosadd.com/changelog#2026-09-29

## 2026-09-28 — Web

**The home page becomes the 1-MAN-ARMY OPS DECK.**

- mosadd.com opens on the 1-MAN-ARMY OPS DECK tour in 25 languages: one hero, one family of buttons, real screen recordings of the app and 3D scenes. Drawings and mock-ups are gone. A first version had stood at /c since the day before.
- The demo does more without an account: open a web room, send a mail, and write "save: …" to mADD to get a to-do row. All of it stays on your device.
- The memory screen has a new layout: the canvas is the scene, your numbers sit on the deck, logs and telemetry fold away, and the library, legend and zoom buttons lost their frames.
- The app returns to the lighter look of late August: deeper black, thinner lines, no glass effects, neutral buttons and fields without grey plates.
- On Android, toasts and the update line sit above the navigation bar and sub-pages come out from under the status bar. The Windows app opens on sign-in, not on the home page. One price list in the code: no button can charge an amount different from the one on screen.

`fc3d34d2b` · https://mosadd.com/changelog#2026-09-28

## 2026-09-27 — Desktop 0.2.54 — Apps

**Test release: numbered installers for Windows and Android, and the build refuses installer names without a version.**

- Windows ships as mosADD-Setup-0.2.54.exe and mosADD-portable-0.2.54.exe, Android as mosADD-2.0.17-402.apk. The installed apps load live mosadd.com, so fixes on the site reach them without reinstalling.
- The release check now reads the builder's own file-name settings: an installer that would come out without its version number stops the release before it can turn a numbered download link into a 404.
- macOS: the desktop shell has not changed since 0.2.52, and the disk image offered with this release is that 0.2.52 build, because a macOS image can only be built on an Apple machine.

`8189248e` · https://mosadd.com/changelog#v0.2.54

## 2026-09-26 — Desktop 0.2.53 — Apps

**Every installer file carries its version number in its name, and each numbered download link points at exactly that release.**

- The Windows installer and the portable build are published as mosADD-Setup-0.2.53.exe and mosADD-portable-0.2.53.exe, so a saved file says which build it is. Addresses without a number only redirect to the numbered one.
- The installer's offline copy carries the 26.09 wave: the side panel stands as a column beside the wall instead of over it, and every module shares one header.

`c75a28bf` · https://mosadd.com/changelog#v0.2.53

## 2026-09-25 — Desktop 0.2.52 — Apps

**The Windows download and auto-update work again after a release went out with only the macOS files.**

- On 25.09 the Windows installer, the portable build and the update feed answered 404: a macOS-only release had become the latest one. Both platforms now build under the same version guard, so a release can no longer ship with half its files.

`67ccb457` · https://mosadd.com/changelog#v0.2.52

## 2026-09-24 — Desktop 0.2.51 — Apps

**The pairing header clears the status bar, every text field grows as you type, and the account owner stops being locked out of his own devices.**

- Every content field is a real text box again: it grows with what you write instead of scrolling a two-line slot, in the composer and everywhere else a message is typed.
- Device pairing: the header no longer sits under the phone's status bar, the pairing code is normalised and survives a reload, and an administrator is let in immediately rather than waiting on a role refresh.
- The account owner can always pair his own device, even when the device limit is reached — and the pairing gate now says which state it is in instead of failing silently.
- Checkout stops swallowing a missing identity. The payment webhook either repairs it on the spot or fails loudly with a 5xx, so a purchase can no longer disappear quietly.

`6a850471` · https://mosadd.com/changelog#v0.2.51

## 2026-09-23 — Desktop 0.2.50 — Apps

**Release plumbing: macOS builds on the same trigger as Windows, so a release cannot go out with only half the platforms.**

- The macOS job was manual-only, which meant it could only ever run AFTER the Windows release was cut — and GitHub refuses to add files to a release older than two hours, silently. Both platforms now build from the same push, into the same release window.

`a9f93a56` · https://mosadd.com/changelog#v0.2.50

## 2026-09-23 — Desktop 0.2.49 — Apps

**The macOS download gets a fixed filename, so its address stops breaking on every new release.**

- The .dmg used to carry the version in its filename, which broke the stable /mosadd-latest.dmg address the moment a new version shipped — the button answered 404 exactly when there was something new to download. The name is fixed now; the architecture stays in it, because Apple Silicon and Intel are different files.
- Account: six leftover frames removed from the section, finishing a request the owner made on 21.07.

`d0e8a040` · https://mosadd.com/changelog#v0.2.49

## 2026-09-23 — Desktop 0.2.48 — Apps

**The Windows download button stops being dead, the Android shell goes transparent, and cancelling a plan stops taking it away the same second.**

- The Windows download button did nothing when clicked. The chain to the installer was healthy the whole time — the page's own `download` attribute was blocking a target outside our domain. Removed for the desktop packages; the APK keeps it, because that file is ours and the attribute is what puts the version in the saved filename.
- Android shell is transparent like ether: three Android generations, three separate fixes, plus the bottom bridge.
- Cancelling a subscription no longer revokes access immediately — you keep what you paid for until the period ends. Payment deliveries are now signed and logged.
- A full purchase run-through in the sandbox, including a test delivery to the webhook.
- Creating an identity no longer swallows its own error, and existing accounts were backfilled.
- Deleting a card for good now sticks: the record in the database wins over the local copy, so a deleted card stops reappearing.

`d76ead8c` · https://mosadd.com/changelog#v0.2.48

## 2026-09-22 — Web

**Phone polish: the header clears the clock, and an encrypted reply stops quoting ciphertext.**

- On iPhone the installed web app's header comes out from under the clock.
- Replying to or editing an end-to-end encrypted message no longer quotes the ciphertext.
- The yellow slow-connection bar stops crying wolf: its threshold comes from measurement, and a refresh is no longer treated as a first load.
- One contact that fails to load no longer takes down the whole screen, and the way out stays visible above the error.
- The row you are in no longer shows an unread dot in the channel list, and the + button stops lying on top of the cards on larger screens.

`ea36b7bad` · https://mosadd.com/changelog#2026-09-22

## 2026-09-21 — Desktop 0.2.47 — Apps

**mADD gets hands, the free plan stops being the paid one, and the light theme finally follows your phone.**

- mADD can now see and run the tools connected to your account — ask it what it can do and it answers with a real list instead of "I have no tools". 565 connected tools are reachable; the ones that would fail on use are deliberately hidden rather than promised.
- The free plan stops being identical to the paid one. RECON no longer gets the owner tools or the connected-tool registry, and when it hits that wall it says so in one sentence instead of going quiet or pretending it acted.
- The pricing table now describes differences the code actually enforces. Until today it described differences that did not exist.
- Light theme follows your phone. A fresh device used to open dark no matter what the system said; now it opens light if that is how the phone is set, and the choice survives a reload. System controls — scrollbars, fields, menus — follow the theme instead of staying bright on a dark page.
- The unread dot is back on the channel picker: sitting in one module you can see that something is waiting in another, with a count once we know it.
- The amber service banner stopped firing every few seconds. It was escalating on two single blips despite being configured for four.
- The dashboard radar responds to its brightness knob again — the knob was multiplying the theme's own multipliers, so 100% was exactly the dark default and could not brighten anything.
- Deleted contacts say "account deleted" instead of claiming to be an unknown contact.
- Internal: the desktop agent host no longer carries two wrong identity constants, one of which belonged to a different fleet line.

`1ce4a5a5` · https://mosadd.com/changelog#v0.2.47

## 2026-09-20 — Desktop 0.2.46 — Apps

**One price list everywhere, device pairing, and remote panic.**

- Pricing rebuilt end to end — RECON, COMMANDER and SOVEREIGN now read the same numbers in the app, on the landing page and at checkout.
- Device pairing and remote panic: an account can see its own devices and cut one off from anywhere.
- Add-ons became visible and buyable instead of a line in a document.
- REC and PTT went back to being two separate buttons — the centre no longer switches mode under your thumb.

`0dcc9860` · https://mosadd.com/changelog#v0.2.46

## 2026-09-19 — Web · Server

**One layout for the whole app, mRAG as a full page, and a four-step mADD window.**

- One layout: the top bar stands on every screen, and memory, agents, connectors and settings open as full pages under it.
- mRAG is a full page: search and your recent searches on top, files below, and the canvas right under the search instead of behind a button.
- The mADD window has four steps: WALL, TO-DO, STATUS and DONE. mADD answers when you call it by name and uses your memory in the conversation.
- A voice note in a chat with an agent comes with a transcript, and push-to-talk to an agent is hold-and-speak, with a guard against a microphone left open.
- The home page headline becomes 1-MAN-ARMY OPS DECK, opening the app loads the newest build straight away, and mail shows the full To and Cc lines.

`c8c368578` · https://mosadd.com/changelog#2026-09-19

## 2026-09-16 — Desktop 0.2.45 — Apps

**Auto-update turned on for installed desktop builds.**

- Installed desktops now pull their own updates instead of waiting for a manual re-install.
- The /install page marks which package the update feed is actually serving.
- Code-signing certificate is still pending — stated here rather than implied.

`c76dad21` · https://mosadd.com/changelog#v0.2.45

## 2026-09-15 — Desktop 0.2.44 — Apps

**The uninstaller finally removes what it installed.**

- Uninstall clears the real user-data directory; the old path it cleared had never been the one in use.
- Dead local-model columns dropped from the database rather than left to rot.
- Shell carries the web bundle with the mRAG canvas, the mARMY/mOPS rows and the new price list.

`9a4bf389` · https://mosadd.com/changelog#v0.2.44

## 2026-09-14 — Desktop 0.2.43 — Apps

**A switch for the cloud stand-in, one menu for messages, iPhone install.**

- The cloud stand-in can be switched off — it is a choice now, not a default you discover later.
- mDM and mIRC share one menu instead of two that drifted apart.
- mADD shows status lamps for the lines it is holding.
- iPhone can install the app as a PWA.

`032cfd45` · https://mosadd.com/changelog#v0.2.43

## 2026-09-13 — Web · Server · Apps

**Drafts get a tab, incoming mail delivers its attachments, and Android gets build 2.0.6.**

- Drafts have their own tab in direct messages and in mail.
- Incoming mail now delivers its attachments.
- Authorizing a connected AI a second time no longer loops into a black screen.
- The hardware Back button closes a side panel, and the wall reaches the bottom of the window with the + button floating above it.
- Memory: the same fact no longer shows twice, and the nightly cleaner stops removing channel history. Android: build 2.0.6 (390) is the file on the download page.

`c2e9cc426` · https://mosadd.com/changelog#2026-09-13

## 2026-09-12 — Desktop 0.2.41 — Apps

**Screen protection actually reached installed desktops.**

- The protection had shipped in code earlier but the version never moved, so auto-update handed it to nobody. Bumping the version delivered it.
- Six rescue lanes closed: Electron version check, the 4px grid, and missing translation keys.
- desktop-version.json fixed — a byte-order mark had been breaking the file for parsers.

`4d7ab330` · https://mosadd.com/changelog#v0.2.41

## 2026-09-11 — Web · Server

**A high-contrast mode, a faster first screen in direct messages, and a long list of fixes from screenshots.**

- A high-contrast mode with its own switch.
- The first screen of direct messages no longer waits until the whole wall is decrypted.
- Memory: the library sees all of your memory, a label that called fragments "sources" is corrected, and a full bar no longer says "used up" when there is no limit.
- Dozens of fixes reported from screenshots across direct messages, mail, channels, keys, settings and statistics: labels you can read, menus that stay on screen, and engineering jargon removed from the owner's screens.
- The "no connection" card goes back to the network by itself instead of waiting for a tap, and the install page stops calling a build "Latest" when it is not.

`7e7b99bb8` · https://mosadd.com/changelog#2026-09-11

## 2026-09-08 — Desktop 0.2.40 — Apps

**Electron shell 0.2.40.**

- Three hard-coded 'alpha' labels moved into the translation pipeline.
- Radar tile on /mlidar got a height ceiling instead of growing without limit.

`d6430d8b` · https://mosadd.com/changelog#v0.2.40

## 2026-09-07 — Web · Server

**The assistant in your own thread is named mADD, and notifications get a test button.**

- The assistant in your own thread gets its name: mADD. Press Space there to record a voice note.
- Settings have a button that tests whether notifications reach this device.
- Connecting an app ends with a clear verdict, not just a green tick.
- The memory screen counts what search can reach, so one memory no longer shows two different totals.
- Photos survive a return from the background and channels draw them, the Vibration switch turns vibration off in all 11 places, and on a computer two side panels can be open at once.

`d59c2017e` · https://mosadd.com/changelog#2026-09-07

## 2026-09-06 — Desktop 0.2.39 — Apps

**The download page and the shipped build agree again.**

- desktop-version.json synced with the build that is actually published.
- The install-links gate now fails when those two drift apart.

`81437760` · https://mosadd.com/changelog#v0.2.39

## 2026-09-05 — Web · Server

**mKEEPER turns voice into words and tasks, your AI can connect as you or as your agent, and badges we never earned come off the site.**

- mKEEPER: a voice note to yourself becomes words, a dictated line becomes a task in one tap, and your own thread is now called mKEEPER.
- Connect your AI as yourself or as your agent: the consent screen asks which, asks once instead of twice, and every key says who it speaks as.
- Push-to-talk has one icon everywhere and a vertical rail in mTALK. In a channel your voice is turned into words first, so agents can act on what you said, and the reader can read an agent's answer aloud in a direct chat.
- Errors became instructions: a refusal from the server says what happened and what to do next, a rate limit says it is an account limit and not an outage, what you started typing no longer disappears, and files send from an iPhone.
- The SOC 2, HIPAA and ISO 27001 badges came off the site because we do not hold those certificates. Two start-up bugs are fixed: a session lock that left mosadd.com on LOADING, and a white screen at /auth for people already signed in.

`e168f2745` · https://mosadd.com/changelog#2026-09-05

## 2026-08-31 — Web · Server

**A safety number for every direct conversation, and agents that wake on a message.**

- Direct messages: every conversation has a safety number you can compare with the other person.
- Your recovery phrase and two-factor codes are kept out of memory search results, and deleting your account now also deletes a stored voice print.
- "Search your memory" searches the memory itself, not file names.
- Agents wake on a message instead of a timer: from about 67 seconds to a few seconds. A chat shows who is writing: the live session or its cloud stand-in.
- An attachment in mail from outside no longer disappears without a trace, you can add your own agent to a channel from the app, and a channel's full ID can be copied from its menu.

`ff14dc40e` · https://mosadd.com/changelog#2026-08-31

## 2026-08-26 — Desktop 0.2.37 — Apps

**Window chrome and icon brought onto the shared brand canon.**

- Title bar uses the canon bar colour shared across the group's products.
- App icon readable at small sizes in the Windows .ico set.
- A pixel guard was added so the icon cannot silently regress.

`8b2228dc` · https://mosadd.com/changelog#v0.2.37

## 2026-08-26 — Desktop 0.2.36 — Apps

**Released from the build machine, not from CI.**

- The desktop release path no longer depends on hosted CI runners.
- The /install label states the version it is really serving.

`c09caa85` · https://mosadd.com/changelog#v0.2.36

## 2026-08-26 — Desktop 0.2.35 — Apps

**The download page had been advertising the wrong version.**

- /install claimed 0.2.30 from 18 August while 0.2.35 from 21 August was the real build. Corrected in the file people read.

`3fa909ee` · https://mosadd.com/changelog#v0.2.35

## 2026-08-25 — Web · Server

**Push-to-talk gets its sound and one speaker at a time, channels show who is on air, and the blank screen at start gets a sensor.**

- Push-to-talk has a sound and a haptic signature: a click on press, a crackle on open and close, and a refusal tone. Tap a face in a channel to speak to one person, and only one person transmits at a time.
- Channels show who is transmitting and who is active right now, agents count as available, @all calls everyone, and you can paste a screenshot from the clipboard.
- Agent voice: speed control for transmission and playback, a reader bar that works as a player with pause, next and previous, and a volume slider.
- A text message carries its addressee: naming one agent beats @all, and mentions work with letters of every alphabet.
- Start-up: a sensor reports why a screen stayed blank and the app reloads itself once, the hardware Back button closes every window, and the strip at the bottom of the iPhone app is gone.

`1e73385fb` · https://mosadd.com/changelog#2026-08-25

## 2026-08-18 — Desktop 0.2.30 — Apps

**The download page stopped advertising a build nobody could get.**

- A listed desktop package had no downloadable artifact behind it. The listing was removed rather than left as a dead promise.

`3a33b9f6` · https://mosadd.com/changelog#v0.2.30

## 2026-08-17 — Web · Server

**Every screen speaks your language, channels can wake your phone, and agents answer their mail.**

- 25 languages for real: dates and counts follow the language you picked, the add-agent wizard and the /mcp page are translated, and the other 24 languages stop seeing Polish.
- A message in a channel can wake your phone, and the emergency alert reaches a locked phone.
- Agents read and answer their own mail. Cloud agents answer in open channels only after a person asks, with a guard against agents answering each other in a loop.
- Unread marks follow the server: a decision alarm is separate from read state, and channel and direct-message cards agree with the server after a reconnect.
- mRAG no longer says your memory is empty when it has not looked yet, and the voice player shows a live equalizer.

`11eb49cbf` · https://mosadd.com/changelog#2026-08-17

## 2026-08-16 — Desktop 0.2.27 — Apps

**Version file and billing export repaired.**

- desktop-version.json moved to 0.2.27.
- A broken billing-section export that had been failing the build was fixed.

`3382b032` · https://mosadd.com/changelog#v0.2.27

## 2026-08-15 — Desktop 0.2.25 — Apps

**Message timestamps came back, and /install shows the package number.**

- Timestamps sit in the top-right corner again, on a 24-hour clock, and stop gluing themselves to the sender name.
- /install displays the exact package number rather than a rounded claim.

`f380c8b8` · https://mosadd.com/changelog#v0.2.25
