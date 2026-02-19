const { execSync } = require('child_process');
try {
  execSync('npx eslint --format json', { encoding: 'utf8', maxBuffer: 10*1024*1024 });
  console.log('NO ISSUES');
} catch(e) {
  const files = JSON.parse(e.stdout).filter(f => f.errorCount + f.warningCount > 0);
  files.forEach(f => {
    const p = f.filePath.replace(/.*stormcom./, '');
    console.log('\n' + p + ': ' + f.errorCount + 'E ' + f.warningCount + 'W');
    f.messages.forEach(m => 
      console.log('  L' + m.line + ': ' + (m.severity === 2 ? 'ERR' : 'WRN') + ' [' + m.ruleId + '] ' + m.message.substring(0, 100))
    );
  });
  console.log('\nTOTAL: ' + files.reduce((s,f) => s + f.errorCount, 0) + ' errors, ' + files.reduce((s,f) => s + f.warningCount, 0) + ' warnings');
}
