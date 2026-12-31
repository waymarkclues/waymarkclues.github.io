// Waymark's own Firebase project, for accounts (account.js) and live games (rooms.js). Both stay hidden until key, project and db are filled in.
// The key only names the project and is meant to be public. database.rules.json decides what anyone may do.
window.WaymarkFirebase = (() => {
const REAL = {key: 'AIzaSyCi02znMNrRCDyRXQHbjgt5Sp1hfKHWFWg', project: 'waymark-clues', db: 'https://waymark-clues-default-rtdb.firebaseio.com'}; // db looks like https://NAME-default-rtdb.firebaseio.com
// On this Mac, ?local uses the test Firebase instead (scripts/firebase/README.md). ?local=NAME also signs in as a pretend Google player
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('local');
if (local !== null && local !== false) return {on: true, test: local || 'player', key: 'local', project: 'demo-waymark', db: 'http://127.0.0.1:9000', ns: '&ns=demo-waymark-default-rtdb', ids: 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/', tokens: 'http://127.0.0.1:9099/securetoken.googleapis.com/v1/'};
return {...REAL, on: !!(REAL.key && REAL.project && REAL.db), ns: '', ids: 'https://identitytoolkit.googleapis.com/v1/', tokens: 'https://securetoken.googleapis.com/v1/'};
})();
