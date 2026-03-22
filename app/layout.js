const React = require('react');

function RootLayout({ children }) {
  return React.createElement(
    'html',
    { lang: 'pt-BR' },
    React.createElement(
      'head',
      null,
      React.createElement('meta', { charSet: 'utf-8' }),
      React.createElement('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
      React.createElement('title', null, 'Payments — Idempotência')
    ),
    React.createElement('body', null, children)
  );
}

module.exports = RootLayout;
module.exports.default = RootLayout;
