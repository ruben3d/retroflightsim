const CopyPlugin = require('copy-webpack-plugin');

const { DefinePlugin } = require('webpack');
const { execFileSync } = require('child_process');
const path = require('path');

const config = {
    entry: './src/script/index.ts',
    devtool: 'inline-source-map',
    output: {
        path: __dirname + '/dist',
        filename: 'bundle.js'
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/,
            },
        ],
    },
    resolve: {
        extensions: ['.ts', '.js'],
    },
    plugins: [
        new CopyPlugin({
            patterns: [
                {
                    from: 'src/*',
                    to: './',
                    flatten: true
                },
                {
                    from: 'assets/*',
                    to: './assets/',
                    flatten: true
                }
            ]
        })
    ]
};

module.exports = ({ phone, sdk } = {}) => {
    const plugins = [...config.plugins, new DefinePlugin({ PHONE_CONTROLS: !!phone })];
    if (!phone) return { ...config, plugins };

    const revision = '6576f93d770b32155411834ddc157269d927481c';
    if (!sdk) throw new Error('Pass --env sdk=../sdk with a Controller+ v0.40.4 checkout');
    const git = (...args) => execFileSync('git', ['-C', sdk, ...args], { encoding: 'utf8' }).trim();
    if (git('rev-parse', 'HEAD') !== revision || git('status', '--porcelain', '--', 'src', 'LICENSE.md')) {
        throw new Error('Expected clean Controller+ SDK sources at ' + revision);
    }

    plugins.push(new CopyPlugin({
        patterns: [
            { from: 'phone/phone.css', to: 'phone.css' },
            { from: path.resolve(sdk, 'LICENSE.md'), to: 'controller-plus.LICENSE.md' },
            { from: 'LICENSE', to: 'LICENSE', toType: 'file' }
        ]
    }));
    return {
        ...config,
        plugins,
        output: { ...config.output, chunkFilename: '[name].js', path: __dirname + '/dist-phone' },
        resolve: { ...config.resolve, alias: { 'controller-plus-host': path.resolve(sdk, 'src/relay-host.mjs') } }
    };
};
