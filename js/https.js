// Sends http visitors to the encrypted address. Only on the real domain, so local tests keep working.
if (location.protocol === 'http:' && /^(www\.)?vallentes\.com$/.test(location.hostname)) location.replace('https://vallentes.com' + location.pathname + location.search + location.hash);
