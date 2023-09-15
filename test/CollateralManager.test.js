const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('CollateralManager', function () {
  let collateralManager;
  let stablecoin;
  let priceOracle;
  let mockToken;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy mock contracts
    const MockPriceOracle = await ethers.getContractFactory('MockPriceOracle');
    priceOracle = await MockPriceOracle.deploy();
    await priceOracle.deployed();

    const MockStablecoin = await ethers.getContractFactory('MockStablecoin');
    stablecoin = await MockStablecoin.deploy();
    await stablecoin.deployed();

    const MockERC20 = await ethers.getContractFactory('MockERC20');
    mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
    await mockToken.deployed();

    // Deploy CollateralManager
    const CollateralManager = await ethers.getContractFactory('CollateralManager');
    collateralManager = await CollateralManager.deploy(
      stablecoin.address,
      priceOracle.address
    );
    await collateralManager.deployed();

    // Add mock token as collateral
    await collateralManager.addCollateralToken(
      mockToken.address,
      8000, // 80% collateral factor
      8500, // 85% liquidation threshold
      800   // 8% liquidation penalty
    );

    // Set up price feed
    await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000')); // $2000 per token
  });

  describe('Deployment', function () {
    it('Should set the correct stablecoin address', async function () {
      expect(await collateralManager.stablecoin()).to.equal(stablecoin.address);
    });

    it('Should set the correct price oracle address', async function () {
      expect(await collateralManager.priceOracle()).to.equal(priceOracle.address);
    });

    it('Should set initial parameters correctly', async function () {
      expect(await collateralManager.minCollateralRatio()).to.equal(15000); // 150%
      expect(await collateralManager.liquidationThreshold()).to.equal(12000); // 120%
    });
  });

  describe('Collateral Management', function () {
    beforeEach(async function () {
      // Approve collateral manager to spend tokens
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('1000'));
    });

    it('Should allow users to add collateral', async function () {
      const amount = ethers.utils.parseEther('1');
      
      await expect(collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        amount
      )).to.emit(collateralManager, 'CollateralAdded')
        .withArgs(user1.address, mockToken.address, amount);
    });

    it('Should reject adding collateral for unsupported tokens', async function () {
      const amount = ethers.utils.parseEther('1');
      const unsupportedToken = ethers.Wallet.createRandom().address;
      
      await expect(collateralManager.connect(user1).addCollateral(
        user1.address,
        unsupportedToken,
        amount
      )).to.be.revertedWith('CollateralManager: Token not supported');
    });

    it('Should reject adding zero amount', async function () {
      await expect(collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        0
      )).to.be.revertedWith('CollateralManager: Amount must be greater than zero');
    });

    it('Should allow users to remove collateral', async function () {
      const amount = ethers.utils.parseEther('1');
      
      // First add collateral
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        amount
      );
      
      // Then remove it
      await expect(collateralManager.connect(user1).removeCollateral(
        user1.address,
        mockToken.address,
        amount
      )).to.emit(collateralManager, 'CollateralRemoved')
        .withArgs(user1.address, mockToken.address, amount);
    });

    it('Should reject removing more collateral than available', async function () {
      const amount = ethers.utils.parseEther('1');
      
      await expect(collateralManager.connect(user1).removeCollateral(
        user1.address,
        mockToken.address,
        amount
      )).to.be.revertedWith('CollateralManager: Insufficient collateral');
    });
  });

  describe('Collateral Token Management', function () {
    it('Should allow owner to add new collateral tokens', async function () {
      const newToken = ethers.Wallet.createRandom().address;
      
      await expect(collateralManager.addCollateralToken(
        newToken,
        7500, // 75% collateral factor
        8000, // 80% liquidation threshold
        1000  // 10% liquidation penalty
      )).to.emit(collateralManager, 'CollateralTokenAdded')
        .withArgs(newToken, 7500, 8000);
    });

    it('Should reject adding token with invalid parameters', async function () {
      const newToken = ethers.Wallet.createRandom().address;
      
      await expect(collateralManager.addCollateralToken(
        newToken,
        10001, // Invalid: > 100%
        mockToken.address,
        1000
      )).to.be.revertedWith('CollateralManager: Invalid collateral factor');
    });

    it('Should allow owner to remove collateral tokens', async function () {
      await expect(collateralManager.removeCollateralToken(mockToken.address))
        .to.emit(collateralManager, 'CollateralTokenRemoved')
        .withArgs(mockToken.address);
    });
  });

  describe('Liquidation', function () {
    beforeEach(async function () {
      // Set up user with collateral and debt
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('1') // $2000 collateral
      );
      
      // Set user debt to make position liquidatable
      await collateralManager.setUserDebt(user1.address, ethers.utils.parseEther('1800')); // $1800 debt
    });

    it('Should identify liquidatable positions', async function () {
      expect(await collateralManager.isLiquidatable(user1.address)).to.be.true;
    });

    it('Should allow liquidation of undercollateralized positions', async function () {
      const liquidationAmount = ethers.utils.parseEther('0.5');
      
      await expect(collateralManager.connect(user2).liquidate(
        user1.address,
        mockToken.address,
        liquidationAmount
      )).to.emit(collateralManager, 'CollateralLiquidated')
        .withArgs(user1.address, mockToken.address, liquidationAmount, user2.address);
    });

    it('Should reject liquidation of safe positions', async function () {
      // Set user debt to make position safe
      await collateralManager.setUserDebt(user1.address, ethers.utils.parseEther('1000')); // $1000 debt
      
      const liquidationAmount = ethers.utils.parseEther('0.5');
      
      await expect(collateralManager.connect(user2).liquidate(
        user1.address,
        mockToken.address,
        liquidationAmount
      )).to.be.revertedWith('CollateralManager: Position not liquidatable');
    });
  });

  describe('Access Control', function () {
    it('Should allow owner to update parameters', async function () {
      await expect(collateralManager.updateMinCollateralRatio(16000))
        .to.emit(collateralManager, 'MinCollateralRatioUpdated')
        .withArgs(16000);
      
      await expect(collateralManager.updateLiquidationThreshold(13000))
        .to.emit(collateralManager, 'LiquidationThresholdUpdated')
        .withArgs(13000);
    });

    it('Should reject parameter updates by non-owner', async function () {
      await expect(collateralManager.connect(user1).updateMinCollateralRatio(16000))
        .to.be.revertedWith('Ownable: caller is not the owner');
    });

    it('Should allow owner to pause/unpause', async function () {
      await expect(collateralManager.pause())
        .to.emit(collateralManager, 'Paused')
        .withArgs(owner.address);
      
      await expect(collateralManager.unpause())
        .to.emit(collateralManager, 'Unpaused')
        .withArgs(owner.address);
    });
  });
});
