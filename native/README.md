# Dagger Online mobile

The iOS and Android apps use the same server-authoritative game and account cookies as the browser. Online play runs in WKWebView or Android System WebView on the first-party HTTPS origin. Offline Arena uses bundled game code, textures, 12 bots and four selectable classes. It has no account, socket or persistent rewards. Network failure at launch offers a default Warrior match.

## Preparing a build

Use Node 24. Run from the repository root. The generated arena and resized app icon stay out of Git. Regenerate them after changing the game.

- iOS 17 and later. Run `sh native/ios/prepare.sh`. Open `native/ios/DaggerOnline.xcodeproj` in Xcode. Debug uses the Preview app identifier and only knightarena.vercel.app. The Release identifier is provisionally `com.daggeronline.game`. Use the owner's Apple Developer team and verify the App Store Connect record before signing. Do not upload an unsigned build.
- Android 10 and later. Use JDK 17, Gradle 8.13 and Android SDK 36. Run `gradle -p native/android :app:assembleDebug :app:bundleRelease`. Debug uses the .preview suffix. Release produces an unsigned AAB until the owner’s upload key is configured outside source control.
- The staging workflow builds both clients. The ephemeral simulator job launches bundled practice on iPhone and iPad, checks real WebGL, advancing world time, Mage selection, the touch joystick and seven skills. It writes a success marker only in Debug. Do not run the CI simulator script on a shared simulator with unsaved work.

## Release gate

Keep production and preview on distinct deployments. Follow AGENTS.md for both web builds, the Node test suite and SHA checks. Test the login layout on /mobile.html, then /game?mobile=1 and all four practice classes. Preview fields are read-only and account APIs reject preview. Never use live credentials, KP storage or a live socket during rehearsal. Do not promote on an incomplete test.

Before release check real touch input on phones and tablets, suspend and resume, incoming calls, keyboard, connection loss, device temperature, camera and skills under load. Verify the authenticated account, report, logout and reconnect paths against isolated services, including multiplayer settlement. Verify the signing identity, privacy declarations, age rating and store review access. Check that the tested production SHA actually serves /mobile.html before distributing Release. Do not change GAME_ORIGIN or PROGRESS_ORIGIN.

## Support operations

The privacy and deletion screens are /mobile.html#privacy and /mobile.html#delete. They must be deployed and publicly reachable on the production origin before listing. The in-game report path is Social → profile → Report player. Blocking is separate. The language filter is a starting list, not comprehensive moderation.

The authorized operator must check the private Blob support/reports/ and support/deletion/ queues daily, review abuse promptly, and record resolution privately. No automatic emails or account erasure are sent by this build. Password verification creates one deletion request per account with a receipt and a 30-day deadline. It does not invalidate current sessions or authorize a new account to reuse existing gear.

Before closing a deletion request, coordinate with the authoritative game process to end active sessions, drain pending writes and prevent stale tickets or late saves from restoring player data. Remove associated account and session records, both progress formats, social connections and identifiable ranking or journal data, respecting any retention obligations. Check that no prior session or reused nickname retrieves the old progress. Notify the requester at the submitted address using only the receipt and completion status. Remove contact details and the resolved request when no longer needed. Never expose the private store, credentials or report contents in public logs. Validate the team's end-to-end process before accepting production requests.
