import { webkit } from 'playwright';

(async () => {
  console.log('Launching WebKit...');
  const browser = await webkit.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('requestfailed', request => console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText));
  page.on('response', response => {
    if (response.status() >= 400 || response.headers()['content-type']?.includes('text/html')) {
       // log suspicious responses
       if (response.url().includes('.js')) {
          console.log(`SUSPICIOUS RESPONSE: ${response.url()} - Status: ${response.status()} - Content-Type: ${response.headers()['content-type']}`);
       }
    }
  });

  console.log('Navigating to http://localhost:5173/');
  try {
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
    console.log('Navigation complete. Waiting 5s...');
    await page.waitForTimeout(5000);
  } catch (err) {
    console.error('Navigation failed:', err);
  }

  await browser.close();
})();
