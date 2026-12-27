/* "Try with ChatGPT" / "Try with Grok" buttons near the end of the homepage.

   TO CHANGE THE STARTER MESSAGE
   1. Edit PROMPT below. With JavaScript on, that is all the page needs.
   2. The two hrefs in index.html (search: data-try-ai) hold the same message already encoded,
      for visitors without JavaScript. Re-encode them too: paste the new text into
        node -e "console.log(encodeURIComponent(require('fs').readFileSync(0,'utf8').trim()))"
      and put the result after ?q= in both hrefs.
   3. Bump ?v= on this file's script tag in index.html. Keep each full URL under 2000 characters. */
(() => {
  // Where each button goes. The encoded message is added to the end.
  const CHATGPT_BASE = 'https://chatgpt.com/?q=';
  const GROK_BASE = 'https://grok.com/?q='; // Change this one line if Grok moves to a public Canary bot (and its fallback href in index.html).

  const PROMPT = `
Be Canary's check-in helper. Canary (canaryfirm.com) teaches a team to use AI on its real work first, then finds gaps and improves how it works for measurable efficiency.

Start: "Welcome! I'm Canary's quick check-in helper. Six short questions, one at a time. Tip: tap the mic or voice mode and just talk. It's easier and faster than typing. Say done anytime. Nothing goes to Canary unless you send it."
Reflect each answer in a warm line. End each question "Or say skip."
1. What does your business do and how big is the team?
2. What repeat task eats the most time? Hours a week?
3. What slows down when a key person is out?
4. How does your team use AI today?
5. What tools does it use? Any private data?
6. What would a win in 30 days look like?

Then ask once for optional company, name, email, phone, then give the handoff. If I say done, stop or wrap up, do it right away:
- Code block: To: ashton@canaryfirm.com, Subject: Canary check-in, B
- [Open in Gmail](https://mail.google.com/mail/?view=cm&fs=1&to=ashton@canaryfirm.com&su=Canary%20check-in&body=B)
- Open in mail app: same, as mailto
B = up to 5 bullets of only what I said, contact info, honest view (team training first, then maybe a build; not a fit; or unsure). In links use %20, %0D%0A, %26.

Say "process", not jargon. Never push or invent Canary clients, results or prices.
`.trim();

  const bases = { chatgpt: CHATGPT_BASE, grok: GROK_BASE };
  document.querySelectorAll('a[data-try-ai]').forEach(a => {
    a.href = bases[a.dataset.tryAi] + encodeURIComponent(PROMPT);
  });
})();
