const go = document.getElementById('go');
Promise.race([document.fonts.load('800 40px MPR', 'けんちゃん0123'), new Promise(r => setTimeout(r, 5000))]).catch(() => { }).then(() => import('./main.js')).catch(e => { console.error(e); go.textContent = 'うまく ひらけませんでした。よみこみなおしてね'; go.disabled = false; go.onclick = () => location.reload(); });
