const fs = require('fs');

function addKeys(file, isRu) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  
  if (isRu) {
    data.cookieConsent = {
      message: "Мы используем файлы cookie для обеспечения правильной работы сайта, персонализации контента и анализа трафика. Продолжая использовать сайт, вы соглашаетесь с нашей политикой использования cookie.",
      accept: "Понятно"
    };
  } else {
    data.cookieConsent = {
      message: "We use cookies to ensure our site works properly, personalize content, and analyze traffic. By continuing to use our site, you agree to our use of cookies.",
      accept: "Got it"
    };
  }
  
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

addKeys('frontend-react/src/locales/ru.json', true);
addKeys('frontend-react/src/locales/en.json', false);
