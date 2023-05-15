const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Stablecoin', function () {
  let stablecoin;
  let collateralManager;
  let priceOracle;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy mock contracts first
    const MockPriceOracle = await ethers.getContractFactory('MockPriceOracle');
    priceOracle = await MockPriceOracle.deploy();
    await priceOracle.deployed();

    const MockCollateralManager = await ethers.getContractFactory('MockCollateralManager');
    collateralManager = await MockCollateralManager.deploy();
    await collateralManager.deployed();

    // Deploy Stablecoin contract
    const Stablecoin = await ethers.getContractFactory('Stablecoin');
    stablecoin = await Stablecoin.deploy(
      'Stablecoin USD',
      'USD',
      collateralManager.address,
      priceOracle.address,
      owner.address
    );
    await stablecoin.deployed();
  });

  describe('Deployment', function () {
    it('Should set the correct name and symbol', async function () {
      expect(await stablecoin.name()).to.equal('Stablecoin USD');
      expect(await stablecoin.symbol()).to.equal('USD');
    });

    it('Should set the correct collateral manager', async function () {
      expect(await stablecoin.collateralManager()).to.equal(collateralManager.address);
    });

    it('Should set the correct price oracle', async function () {
      expect(await stablecoin.priceOracle()).to.equal(priceOracle.address);
    });

    it('Should set the correct fee recipient', async function () {
      expect(await stablecoin.feeRecipient()).to.equal(owner.address);
    });

    it('Should set initial fees correctly', async function () {
      expect(await stablecoin.mintingFee()).to.equal(50); // 0.5%
      expect(await stablecoin.burningFee()).to.equal(30); // 0.3%
    });
  });

  describe('Minting', function () {
    it('Should allow minting by collateral manager', async function () {
      const amount = ethers.utils.parseEther('1000');
      
      await expect(stablecoin.connect(collateralManager).mint(user1.address, amount))
        .to.emit(stablecoin, 'Mint')
        .withArgs(user1.address, amount.sub(amount.mul(50).div(10000)), amount.mul(50).div(10000));
    });

    it('Should reject minting by non-collateral manager', async function () {
      const amount = ethers.utils.parseEther('1000');
      
      await expect(stablecoin.connect(user1).mint(user2.address, amount))
        .to.be.revertedWith('Stablecoin: Only collateral manager');
    });

    it('Should reject minting zero amount', async function () {
      await expect(stablecoin.connect(collateralManager).mint(user1.address, 0))
        .to.be.revertedWith('Stablecoin: Amount must be greater than zero');
    });

    it('Should reject minting when paused', async function () {
      await stablecoin.pause();
      
      const amount = ethers.utils.parseEther('1000');
      await expect(stablecoin.connect(collateralManager).mint(user1.address, amount))
        .to.be.revertedWith('Pausable: paused');
    });
  });

  describe('Burning', function () {
    beforeEach(async function () {
      // First mint some tokens
      const amount = ethers.utils.parseEther('1000');
      await stablecoin.connect(collateralManager).mint(user1.address, amount);
    });

    it('Should allow burning by collateral manager', async function () {
      const amount = ethers.utils.parseEther('100');
      
      await expect(stablecoin.connect(collateralManager).burn(user1.address, amount))
        .to.emit(stablecoin, 'Burn')
        .withArgs(user1.address, amount.sub(amount.mul(30).div(10000)), amount.mul(30).div(10000));
    });

    it('Should reject burning by non-collateral manager', async function () {
      const amount = ethers.utils.parseEther('100');
      
      await expect(stablecoin.connect(user1).burn(user1.address, amount))
        .to.be.revertedWith('Stablecoin: Only collateral manager');
    });

    it('Should reject burning more than balance', async function () {
      const amount = ethers.utils.parseEther('2000');
      
      await expect(stablecoin.connect(collateralManager).burn(user1.address, amount))
        .to.be.revertedWith('Stablecoin: Insufficient balance');
    });
  });

  describe('Fee Management', function () {
    it('Should allow owner to update fees', async function () {
      await expect(stablecoin.updateFees(100, 80))
        .to.emit(stablecoin, 'FeesUpdated')
        .withArgs(100, 80);
      
      expect(await stablecoin.mintingFee()).to.equal(100);
      expect(await stablecoin.burningFee()).to.equal(80);
    });

    it('Should reject updating fees by non-owner', async function () {
      await expect(stablecoin.connect(user1).updateFees(100, 80))
        .to.be.revertedWith('Ownable: caller is not the owner');
    });

    it('Should reject fees that are too high', async function () {
      await expect(stablecoin.updateFees(1001, 100))
        .to.be.revertedWith('Stablecoin: Minting fee too high');
      
      await expect(stablecoin.updateFees(100, 1001))
        .to.be.revertedWith('Stablecoin: Burning fee too high');
    });
  });

  describe('Access Control', function () {
    it('Should allow owner to update collateral manager', async function () {
      await expect(stablecoin.updateCollateralManager(user1.address))
        .to.emit(stablecoin, 'CollateralManagerUpdated')
        .withArgs(user1.address);
    });

    it('Should allow owner to update price oracle', async function () {
      await expect(stablecoin.updatePriceOracle(user1.address))
        .to.emit(stablecoin, 'PriceOracleUpdated')
        .withArgs(user1.address);
    });

    it('Should allow owner to update minimum collateral ratio', async function () {
      await expect(stablecoin.updateMinCollateralRatio(16000))
        .to.emit(stablecoin, 'MinCollateralRatioUpdated')
        .withArgs(16000);
    });

    it('Should reject invalid addresses', async function () {
      await expect(stablecoin.updateCollateralManager(ethers.constants.AddressZero))
        .to.be.revertedWith('Stablecoin: Invalid address');
    });
  });

  describe('Pause Functionality', function () {
    it('Should allow owner to pause', async function () {
      await expect(stablecoin.pause())
        .to.emit(stablecoin, 'Paused')
        .withArgs(owner.address);
    });

    it('Should allow owner to unpause', async function () {
      await stablecoin.pause();
      await expect(stablecoin.unpause())
        .to.emit(stablecoin, 'Unpaused')
        .withArgs(owner.address);
    });

    it('Should reject pause by non-owner', async function () {
      await expect(stablecoin.connect(user1).pause())
        .to.be.revertedWith('Ownable: caller is not the owner');
    });
  });
});
