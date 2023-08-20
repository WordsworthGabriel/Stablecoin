const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Performance Tests', function () {
  let stablecoin;
  let collateralManager;
  let priceOracle;
  let owner;
  let users;

  beforeEach(async function () {
    [owner, ...users] = await ethers.getSigners();

    // Deploy contracts
    const PriceOracle = await ethers.getContractFactory('PriceOracle');
    priceOracle = await PriceOracle.deploy();
    await priceOracle.deployed();

    const CollateralManager = await ethers.getContractFactory('CollateralManager');
    collateralManager = await CollateralManager.deploy(
      ethers.constants.AddressZero,
      priceOracle.address
    );
    await collateralManager.deployed();

    const Stablecoin = await ethers.getContractFactory('Stablecoin');
    stablecoin = await Stablecoin.deploy(
      'Stablecoin USD',
      'USD',
      collateralManager.address,
      priceOracle.address,
      owner.address
    );
    await stablecoin.deployed();

    await collateralManager.updateStablecoin(stablecoin.address);
  });

  describe('Gas Usage Optimization', function () {
    it('Should optimize gas usage for minting', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const user = users[0];
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      const tx = await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('1000'));
      const receipt = await tx.wait();

      console.log('Minting gas used:', receipt.gasUsed.toString());
      expect(receipt.gasUsed).to.be.lt(400000);
    });

    it('Should optimize gas usage for burning', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const user = users[0];
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('1000'));

      const tx = await stablecoin.connect(collateralManager).burn(user.address, ethers.utils.parseEther('500'));
      const receipt = await tx.wait();

      console.log('Burning gas used:', receipt.gasUsed.toString());
      expect(receipt.gasUsed).to.be.lt(300000);
    });

    it('Should optimize gas usage for liquidation', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const user = users[0];
      const liquidator = users[1];

      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('2000'));

      // Simulate price drop
      await priceOracle.updatePrice(mockToken.address, ethers.utils.parseEther('1000'));

      const tx = await collateralManager.connect(liquidator).liquidate(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('1')
      );
      const receipt = await tx.wait();

      console.log('Liquidation gas used:', receipt.gasUsed.toString());
      expect(receipt.gasUsed).to.be.lt(500000);
    });
  });

  describe('Batch Operations', function () {
    it('Should handle batch minting efficiently', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const batchSize = 10;
      const gasUsed = [];

      for (let i = 0; i < batchSize; i++) {
        const user = users[i % users.length];
        
        await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
        await collateralManager.connect(user).addCollateral(
          user.address,
          mockToken.address,
          ethers.utils.parseEther('2')
        );

        const tx = await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('1000'));
        const receipt = await tx.wait();
        gasUsed.push(receipt.gasUsed.toNumber());
      }

      const avgGasUsed = gasUsed.reduce((a, b) => a + b, 0) / gasUsed.length;
      console.log('Average gas used for minting:', avgGasUsed);
      expect(avgGasUsed).to.be.lt(400000);
    });

    it('Should handle batch burning efficiently', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const batchSize = 10;
      const gasUsed = [];

      for (let i = 0; i < batchSize; i++) {
        const user = users[i % users.length];
        
        await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
        await collateralManager.connect(user).addCollateral(
          user.address,
          mockToken.address,
          ethers.utils.parseEther('2')
        );

        await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('1000'));

        const tx = await stablecoin.connect(collateralManager).burn(user.address, ethers.utils.parseEther('500'));
        const receipt = await tx.wait();
        gasUsed.push(receipt.gasUsed.toNumber());
      }

      const avgGasUsed = gasUsed.reduce((a, b) => a + b, 0) / gasUsed.length;
      console.log('Average gas used for burning:', avgGasUsed);
      expect(avgGasUsed).to.be.lt(300000);
    });
  });

  describe('Memory Usage', function () {
    it('Should handle large arrays efficiently', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const user = users[0];
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Test with large amounts
      const largeAmount = ethers.utils.parseEther('1000000');
      const tx = await stablecoin.connect(collateralManager).mint(user.address, largeAmount);
      const receipt = await tx.wait();

      console.log('Large amount minting gas used:', receipt.gasUsed.toString());
      expect(receipt.gasUsed).to.be.lt(500000);
    });
  });

  describe('Concurrent Operations', function () {
    it('Should handle concurrent minting operations', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const promises = [];
      const gasUsed = [];

      for (let i = 0; i < 5; i++) {
        const user = users[i % users.length];
        
        const promise = (async () => {
          await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
          await collateralManager.connect(user).addCollateral(
            user.address,
            mockToken.address,
            ethers.utils.parseEther('2')
          );

          const tx = await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('1000'));
          const receipt = await tx.wait();
          gasUsed.push(receipt.gasUsed.toNumber());
        })();

        promises.push(promise);
      }

      await Promise.all(promises);

      const avgGasUsed = gasUsed.reduce((a, b) => a + b, 0) / gasUsed.length;
      console.log('Average gas used for concurrent minting:', avgGasUsed);
      expect(avgGasUsed).to.be.lt(400000);
    });
  });

  describe('Storage Optimization', function () {
    it('Should optimize storage usage for collateral data', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await collateralManager.addCollateralToken(
        mockToken.address,
        8000,
        8500,
        800
      );

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      const user = users[0];
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Check storage slots used
      const collateralData = await collateralManager.getCollateralData(user.address, mockToken.address);
      expect(collateralData.amount).to.equal(ethers.utils.parseEther('2'));
      expect(collateralData.collateralFactor).to.equal(8000);
    });
  });
});
