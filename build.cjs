const webpack = require('webpack');
const { ModuleFederationPlugin } = webpack.container;
const path = require('node:path');
const fs = require('node:fs');
const { dependencies } = require('./package.json');

// Each entry produces its own deployable directory. The shell supplies Angular.
const builds = {
  intake: './src/intake.ts',
  dispatch1: './src/dispatch-v1.ts',
  dispatch2: './src/dispatch-v2.ts',
  reports: './src/reports.ts',
};
const dispatchOnly = process.argv[2] === 'dispatch';
const share = (host) => Object.fromEntries(['@angular/core', 'rxjs'].map(key => [
  key, { singleton: true, strictVersion: true, requiredVersion: dependencies[key],
         ...(host ? {} : { import: false }) }
]));

function config(name) {
  const host = name === 'shell';
  const federation = host ? {
    // The optional v2 container is connected on demand in load-upgrade.ts.
    remotes: Object.fromEntries(Object.keys(builds).filter(key => key !== 'dispatch2').map(key => [
      key, key + '@./' + key + '/remoteEntry.js'
    ]))
  } : { filename: 'remoteEntry.js', exposes: { './Panel': builds[name] } };
  return {
    name, mode: 'production', devtool: false,
    entry: host ? './src/main.ts' : {},
    output: {
      uniqueName: name, clean: true, publicPath: 'auto',
      path: path.join(__dirname, 'dist', host ? 'host' : name),
      filename: '[name].js', chunkFilename: '[id].[contenthash:8].js'
    },
    resolve: { extensions: ['.ts', '.js', '.mjs'] },
    module: { rules: [{ test: /\.ts$/, loader: 'ts-loader', options: { transpileOnly: true } }] },
    plugins: [new ModuleFederationPlugin({ name, shared: share(host), ...federation })],
    performance: { hints: false }
  };
}

const targets = dispatchOnly ? ['dispatch2'] : ['shell', ...Object.keys(builds)];
webpack(targets.map(config), (error, stats) => {
  if (error || stats.hasErrors()) {
    console.error(error || stats.toString({ all: false, errors: true }));
    process.exitCode = 1;
    return;
  }
  if (!dispatchOnly) {
    for (const file of ['index.html', 'styles.css']) fs.copyFileSync('src/' + file, 'dist/' + file);
  }
  console.log('Built ' + targets.join(', '));
});
