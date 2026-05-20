async function test() {
  const uid = 5;
  try {
    const res = await fetch('http://localhost:3000/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'call',
        params: { uid }
      })
    });
    const data = await res.json();
    console.log("Keys in response:", Object.keys(data));
    if (data.result && data.result.tasks) {
      console.log(`Total tasks returned: ${data.result.tasks.length}`);
      data.result.tasks.slice(0, 5).forEach((t, i) => {
        console.log(`Task #${i+1}: ID=${t.task_id}, Name=${t.name}, Proj=${t.project_name}, ParentProj=${t.parent_project_id}, Deadline=${t.date_deadline}`);
      });
    } else {
      console.log("No tasks in result:", data);
    }
  } catch (err) {
    console.error("Local fetch error:", err);
  }
}

test();
