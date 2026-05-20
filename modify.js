const fs = require('fs');

const path = 'c:/Users/Admin/Documents/Projects/petringapp/src/app/api/tasks/checkApi.ts';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /(\"priority\"\s*:\s*\"[^\"]*\"\s*,)/g,
  '$1\n        "numbersOfDays": "0",'
);

fs.writeFileSync(path, code, 'utf8');
console.log('Update complete.');
