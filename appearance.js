// Set the stored appearance before rendering the first frame.
try {
  if (localStorage.getItem('retest.next.theme') === 'night') {
    document.documentElement.dataset.theme = 'night'
    document.querySelector('meta[name="theme-color"]').content = '#17181b'
  }
} catch { /* The toggle still works for the current page. */ }
