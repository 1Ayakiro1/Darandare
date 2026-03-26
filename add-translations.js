const fs = require('fs');

function addKeys(file, isRu) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.blog) data.blog = {};
  
  if (isRu) {
    data.blog.noBannedUsers = "Нет забаненных пользователей";
    data.blog.banDescription = "Вы уверены, что хотите забанить пользователя @";
    data.blog.banReasonPlaceholder = "Укажите причину для пользователя...";
  } else {
    data.blog.noBannedUsers = "No banned users";
    data.blog.banDescription = "Are you sure you want to ban user @";
    data.blog.banReasonPlaceholder = "Specify reason for the user...";
  }
  
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

addKeys('frontend-react/src/locales/ru.json', true);
addKeys('frontend-react/src/locales/en.json', false);
