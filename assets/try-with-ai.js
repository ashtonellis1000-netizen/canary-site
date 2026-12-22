/* "Try with ChatGPT" / "Try with Grok" buttons in the homepage hero.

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
I'm checking out Canary, a company that helps businesses use AI well. Please read about Canary at https://canaryfirm.com and https://canaryfirm.com/llms.txt. Canary starts by teaching a team how to use AI on its real work, then learns how that work runs and builds the system around it. It offers three steps: Train (a team workshop, from $3,000), Build (a system built around one part of the work, from $3,000), and Run (keeping it running, from $350 a month).

Then ask me one question at a time about my business and what repeats every week. Once you understand my situation, suggest where I could start and what Canary's Train, Build, or Run could do for me. If Canary isn't a good fit, tell me straight. Base what you say about Canary on its site, and don't invent clients or results. I may want to come back to this conversation later.
`.trim();

  const bases = { chatgpt: CHATGPT_BASE, grok: GROK_BASE };
  document.querySelectorAll('a[data-try-ai]').forEach(a => {
    a.href = bases[a.dataset.tryAi] + encodeURIComponent(PROMPT);
  });
})();
