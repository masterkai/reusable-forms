module.exports = function configureKarma(config) {
  config.set({
    frameworks: ['jasmine'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
    ],
    listenAddress: '127.0.0.1',
    hostname: '127.0.0.1',
    port: 0,
    concurrency: 1,
    customLaunchers: {
      ChromeHeadlessCI: {
        base: 'ChromeHeadless',
        // Explicitly select unified headless mode for current Chrome for
        // Testing builds, especially on the macOS arm64 GitHub runner.
        flags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      },
    },
  });
};
