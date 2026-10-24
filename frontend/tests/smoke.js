// Simple frontend smoke check using global fetch (Node 18+)
(async () => {
    try {
        const res = await fetch(process.env.SMOKE_FRONTEND_URL || 'http://localhost:3002/');
        if (res.status !== 200) {
            console.error('Frontend returned non-200 status:', res.status);
            process.exit(2);
        }
        console.log('Frontend smoke test OK (200)');
        process.exit(0);
    } catch (err) {
        console.error('Frontend smoke test failed:', err);
        process.exit(2);
    }
})();
