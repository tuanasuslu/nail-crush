nail crush. — prototype 03
Technical QA revision, 2 December 2026.
Open index.html in Chrome, or publish it to static hosting. No Pinterest connection or backend.
Changes: maximum 60 images; longest edge 1600 px, JPEG quality .86; concurrent import guard; crop modal fallback and DPR preview; bounded export canvas; HTTP(S) source validation; viewport fallback; reduced-motion choice animation; local storage error notice.
Design, wordmark, and regular swipe feedback retained. Assets remain embedded for single-file portability; UI fonts may fall back if unavailable locally.
Tests: Chromium mobile viewport, upload, crop, right-drag feedback, comparison, exact two finalists, URL link, PNG, undo, rescue. No actual iOS/Android test; persistence across reload not verified because navigation blocked in test environment. Older Safari modal fallback not tested on physical device.
