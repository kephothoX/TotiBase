require('@nomicfoundation/hardhat-toolbox');
require('dotenv').config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    compilers: [
      {
        version: '0.8.20',
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true, // Enable IR-based compiler to fix "Stack too deep" errors
        },
      },
      {
        version: '0.8.19',
        settings: {
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true, // Enable IR-based compiler to fix "Stack too deep" errors
        },
      },
    ],
  },
  networks: {
    // Local development network
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: 'http://127.0.0.1:8545',
      chainId: 31337,
    },
    // Tenderly Virtual Mainnet
    tenderlyMainnet: {
      url: process.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: parseInt(process.env.VITE_TENDERLY_VIRTUAL_MAINNET_CHAIN_ID || '73571'),
    },
    // Tenderly Virtual Sepolia
    tenderlySepolia: {
      url: process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: parseInt(process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID || '73572'),
    },
    // Tenderly Optimism Sepolia
    tenderlyOptimismSepolia: {
      url: process.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 11155420,
    },
    // Tenderly Arbitrum Sepolia
    tenderlyArbitrumSepolia: {
      url: process.env.VITE_TENDERLY_ARBITRUM_SEPOLIA_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 421614,
    },
    // Tenderly Polygon Amoy
    tenderlyPolygonAmoy: {
      url: process.env.VITE_TENDERLY_POLYGON_AMOY_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 80002,
    },
    // Tenderly Base Sepolia
    tenderlyBaseSepolia: {
      url: process.env.VITE_TENDERLY_BASE_SEPOLIA_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 84532,
    },
    // Tenderly Avalanche
    tenderlyAvalanche: {
      url: process.env.VITE_TENDERLY_AVALANCHE_RPC || '',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 43113,
    },
    // Ethereum Sepolia Testnet
    sepolia: {
      url: process.env.VITE_RPC_URL || 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 11155111,
    },
    // Polygon Mumbai Testnet
    mumbai: {
      url: process.env.MUMBAI_RPC_URL || 'https://rpc-mumbai.maticvigil.com',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 80001,
    },
    // Polygon Mainnet
    polygon: {
      url: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 137,
    },
    // Ethereum Mainnet
    mainnet: {
      url: process.env.MAINNET_RPC_URL || 'https://mainnet.infura.io/v3/YOUR_INFURA_KEY',
      accounts: process.env.VITE_PRIVATE_KEY ? [process.env.VITE_PRIVATE_KEY] : [],
      chainId: 1,
    },
  },
  paths: {
    sources: './contracts',
    tests: './test',
    cache: './cache',
    artifacts: './artifacts',
  },
  etherscan: {
    apiKey: {
      sepolia: process.env.ETHERSCAN_API_KEY || '',
      polygonMumbai: process.env.POLYGONSCAN_API_KEY || '',
      polygon: process.env.POLYGONSCAN_API_KEY || '',
      mainnet: process.env.ETHERSCAN_API_KEY || '',
    },
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS === 'true',
    currency: 'USD',
    coinmarketcap: process.env.COINMARKETCAP_API_KEY,
  },
};
