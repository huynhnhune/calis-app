## Why

The stakeholder, 2026-12-14, after `polish-unsaved-dialog` fixed the overflow, with a screenshot of `Bỏ bài đang soạn?`: "thiết kế lại pop up này cho đúng style hiện tại của app và đẹp" (redesign this pop-up in the app's current style, and make it pretty). In the screenshot the cancel button is a bare text and the confirm button is a bare box with a dark outline: neither looks like the app's buttons.

## What Changes

- The shared confirm dialog gets the app's card, heading, text and button styles, two equal buttons and a clearer dimmed backdrop.
- The prototype's matching dialog does the same.
- No behaviour, wording, order or business rule changes; no scenario is added.
