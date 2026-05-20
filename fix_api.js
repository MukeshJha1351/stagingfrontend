const fs = require('fs');
let code = fs.readFileSync('src/app/api/tasks/checkApi.ts', 'utf8');

// 1. Remove all instances of "parent_project_id": "" to prevent duplicates
code = code.replace(/"parent_project_id"\s*:\s*"",?\r?\n?\s*/g, '');

// 2. Insert "parent_project_id" right below "project_name"
code = code.replace(/("project_name"\s*:\s*"[^"]+",?)/g, '$1\n        "parent_project_id": "",');

// Optional: Also put some sample Live sub-projects for test like before
code = code.replace(/"parent_project_id": "",\s*"task_id": 1310,/, '"parent_project_id": 999,\n        "task_id": 1310,');
code = code.replace(/"parent_project_id": "",\s*"task_id": 1296,/, '"parent_project_id": 999,\n        "task_id": 1296,');

fs.writeFileSync('src/app/api/tasks/checkApi.ts', code, 'utf8');
console.log("Successfully injected parent_project_id for Projects into all objects in checkApi.ts");
