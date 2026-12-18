// Fixed, fictional decision cards. No user-authored text or executable links.
type Option = readonly [action: string, explanation: string];
type Step = { safe: Option; risky: Option };
type Lesson = {
  title: string;
  scene: string;
  first: Step;
  follow: readonly [afterSafe: string, afterRisk: string];
  second: Step;
};
export const lessons: readonly Lesson[] = [
  {
    title: "Network login",
    scene:
      "Mina joins the guest network at Orbit Studio. A welcome screen asks her to use her personal email account.",
    first: {
      safe: [
        "Ask the studio host how guests connect.",
        "A known host can confirm the expected steps before Mina shares anything.",
      ],
      risky: [
        "Continue with the personal account.",
        "A network name and a welcome screen do not establish who operates the page.",
      ],
    },
    follow: [
      "The host says guests only need a printed voucher.",
      "Mina continued, then learned that guests only need a printed voucher.",
    ],
    second: {
      safe: [
        "Close the page and report the mismatch to the host.",
        "The host can investigate the unexpected request. If a password was shared, change it through the real provider.",
      ],
      risky: [
        "Trust the page because the studio logo matches.",
        "A familiar logo can be copied. It does not resolve the conflicting instructions.",
      ],
    },
  },
  {
    title: "Router firmware",
    scene:
      "An interruption on Kai’s tablet claims the family router needs an urgent firmware fix.",
    first: {
      safe: [
        "Check the router’s usual management app.",
        "The management app provides an independent way to check the installed version.",
      ],
      risky: [
        "Accept the update from the interruption.",
        "The interruption gives no assurance that the package belongs to this router.",
      ],
    },
    follow: [
      "The management app lists an update for the router.",
      "Kai selected the prompt but paused before installing. The management app also lists an update.",
    ],
    second: {
      safe: [
        "Confirm the model and update through the management app.",
        "Matching the device model and using its trusted updater reduces the risk of installing the wrong package.",
      ],
      risky: [
        "Use the first package because its version number matches.",
        "A matching version label cannot establish the source or integrity of a package.",
      ],
    },
  },
  {
    title: "Public Wi-Fi",
    scene:
      "Ari’s laptop offers to reconnect automatically to a familiar network name in a new café.",
    first: {
      safe: [
        "Confirm the café network with staff.",
        "A remembered name can appear in more than one place. Staff can clarify the venue’s connection process.",
      ],
      risky: [
        "Join because the laptop remembers the name.",
        "Automatic recognition of a name does not verify the operator.",
      ],
    },
    follow: [
      "Staff confirm the café offers guest access. Ari is leaving.",
      "Ari joined automatically and is now leaving the café.",
    ],
    second: {
      safe: [
        "Disable auto-join for this temporary network.",
        "Future connections will require a deliberate choice.",
      ],
      risky: [
        "Keep auto-join enabled for any future visit.",
        "The device could reconnect when Ari has not checked the location or operator.",
      ],
    },
  },
  {
    title: "Hotel Wi-Fi",
    scene:
      "At Lakeglass Inn, Noor sees a payment request for Wi-Fi that the booking lists as included.",
    first: {
      safe: [
        "Verify the charge at reception.",
        "Reception can check the booking without relying on the unexpected page.",
      ],
      risky: [
        "Accept the fee to finish connecting.",
        "A surprise charge warrants checking the terms before proceeding.",
      ],
    },
    follow: [
      "Reception confirms the room includes access.",
      "Noor selected payment but stopped before entering details. Access is included.",
    ],
    second: {
      safe: [
        "Close the request and follow the desk’s verified instructions.",
        "An independent source resolved the discrepancy without exposing payment details.",
      ],
      risky: [
        "Use the help number displayed in the payment request.",
        "Contact details on the disputed page may lead back to the same operator.",
      ],
    },
  },
  {
    title: "Airport Wi-Fi",
    scene:
      "At Vale Terminal, Pia sees two similar guest network names while waiting to board.",
    first: {
      safe: [
        "Check the official terminal information desk.",
        "The operator can explain the correct name and connection flow.",
      ],
      risky: [
        "Choose whichever signal is stronger.",
        "Signal strength measures reception and says nothing about authorization.",
      ],
    },
    follow: [
      "The desk explains that access is browser-only. Pia sees an installation request.",
      "Pia chose the stronger signal. A prompt asks her to install a device profile.",
    ],
    second: {
      safe: [
        "Cancel the profile request and use a known connection.",
        "A device profile may change trust or network settings beyond this visit.",
      ],
      risky: [
        "Install the profile just for the flight delay.",
        "Settings installed now may remain active after leaving the airport.",
      ],
    },
  },
  {
    title: "OAuth permissions",
    scene:
      "Jae tries a fictional calendar widget called Daystone. It asks for permission to edit all stored files.",
    first: {
      safe: [
        "Decline and review the requested permissions.",
        "Editing every file exceeds the apparent needs of a calendar widget.",
      ],
      risky: [
        "Approve because sign-in happened at the real provider.",
        "A genuine consent screen can still grant excessive access to an app.",
      ],
    },
    follow: [
      "Jae declined. An older Daystone grant appears in connected apps.",
      "Jae approved. Daystone now appears in connected apps.",
    ],
    second: {
      safe: [
        "Review and revoke unnecessary grants at the provider.",
        "Removing the grant limits future access. Review past activity separately.",
      ],
      risky: [
        "Close the browser and assume access has ended.",
        "An app authorization can outlast the browser session.",
      ],
    },
  },
  {
    title: "Single sign-on",
    scene:
      "A workspace message asks Lin to repeat company sign-in while the usual dashboard is still open.",
    first: {
      safe: [
        "Open the saved workspace bookmark independently.",
        "A known route avoids relying on the message’s destination.",
      ],
      risky: [
        "Follow the message because the company colors look right.",
        "Colors and logos do not establish a sign-in page’s origin.",
      ],
    },
    follow: [
      "The saved dashboard shows no pending request.",
      "Lin followed the message, then noticed the normal dashboard has no pending request.",
    ],
    second: {
      safe: [
        "Report the unexpected flow through the normal support channel.",
        "Support can check the event without needing Lin’s credentials.",
      ],
      risky: [
        "Ask the message sender to confirm the request.",
        "The same unverified sender cannot independently establish legitimacy.",
      ],
    },
  },
  {
    title: "MFA prompts",
    scene:
      "Sam receives an approval request while reading a book. Sam has not started a sign-in.",
    first: {
      safe: [
        "Deny the unexpected request.",
        "An approval should correspond to a sign-in Sam initiated.",
      ],
      risky: [
        "Approve once to stop the notifications.",
        "Approval could complete someone else’s sign-in.",
      ],
    },
    follow: [
      "The requests repeat after Sam denies one.",
      "Sam approved one request and notices an unfamiliar session.",
    ],
    second: {
      safe: [
        "Review sessions through account settings and contact support.",
        "Ending unfamiliar sessions and reporting the incident helps contain possible access.",
      ],
      risky: [
        "Silence notifications and leave the account unchanged.",
        "Muting notices does not address the sign-in attempts or an active session.",
      ],
    },
  },
  {
    title: "Passkeys",
    scene:
      "Bea gets an unexpected request to add a passkey for a device she does not recognize.",
    first: {
      safe: [
        "Cancel and check the account’s security settings.",
        "Passkey enrollment should be an intentional action on a trusted device.",
      ],
      risky: [
        "Allow enrollment because passkeys are secure.",
        "Strong authentication does not make an unrecognized enrollment safe.",
      ],
    },
    follow: [
      "Bea discovers an unfamiliar passkey in account settings.",
      "After approving, Bea sees an unfamiliar passkey in account settings.",
    ],
    second: {
      safe: [
        "Secure a recovery method and remove the unknown passkey through the provider.",
        "Keeping a trusted recovery path helps avoid lockout while removing unauthorized access.",
      ],
      risky: [
        "Change only the password and leave the unknown passkey.",
        "A registered passkey can remain usable independently of the password.",
      ],
    },
  },
  {
    title: "QR codes",
    scene:
      "An unfamiliar sticker covers part of a printed payment sign at Tavi’s bike station.",
    first: {
      safe: [
        "Open the bike service’s usual app instead.",
        "The app provides a route independent of a sticker that may have been replaced.",
      ],
      risky: [
        "Trust the sticker because it is on the sign.",
        "Physical placement alone cannot verify the destination of a QR code.",
      ],
    },
    follow: [
      "The app shows an active rental with no amount due.",
      "Tavi opened a payment page, but the service app shows nothing due.",
    ],
    second: {
      safe: [
        "Use the app to report the altered sign.",
        "The operator can inspect the sign without Tavi sharing payment information.",
      ],
      risky: [
        "Pay the small amount to avoid a possible penalty.",
        "A small fee can still expose financial details and does not settle a verified debt.",
      ],
    },
  },
  {
    title: "Certificate warning",
    scene:
      "Rin’s browser cannot verify a certificate while opening a familiar project site.",
    first: {
      safe: [
        "Stop before sharing any information.",
        "The warning means the browser cannot confirm the expected secure connection.",
      ],
      risky: [
        "Bypass the warning because the site worked yesterday.",
        "Past visits cannot validate the current connection.",
      ],
    },
    follow: [
      "Rin checks the device clock and the warning persists.",
      "Rin continued briefly and the warning appears again.",
    ],
    second: {
      safe: [
        "Contact the site administrator using a known channel.",
        "An administrator can investigate a configuration problem or a connection issue.",
      ],
      risky: [
        "Add a permanent exception to hide the warning.",
        "An exception can hide future validation problems without fixing the cause.",
      ],
    },
  },
  {
    title: "Software updates",
    scene:
      "While reading an article, Dev sees an unexpected claim that the media player is out of date.",
    first: {
      safe: [
        "Check for updates inside the installed app.",
        "An established update mechanism can verify whether an update is needed.",
      ],
      risky: [
        "Download the offered installer from the article.",
        "A page about unrelated content is not a trusted distribution channel.",
      ],
    },
    follow: [
      "The installed app reports it is current.",
      "Dev downloaded the file without opening it. The app reports it is current.",
    ],
    second: {
      safe: [
        "Dismiss the notice and discard any unverified download.",
        "Keeping updates in the trusted app reduces the risk of running an unrelated program.",
      ],
      risky: [
        "Run the offered file to see which version it contains.",
        "Running an unknown file gives it a chance to act before its purpose is understood.",
      ],
    },
  },
];
