const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Integration Tests', function () {
  let stablecoin;
  let collateralManager;
  let priceOracle;
  let governanceToken;
  let governance;
  let securityManager;
  let owner;
  let user1;
  let user2;
  let mockToken;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy all contracts
    await deployContracts();
    await setupContracts();
  });

  async function deployContracts() {
    // Deploy PriceOracle
    const PriceOracle = await ethers.getContractFactory('PriceOracle');
    priceOracle = await PriceOracle.deploy();
    await priceOracle.deployed();

    // Deploy CollateralManager
    const CollateralManager = await ethers.getContractFactory('CollateralManager');
    collateralManager = await CollateralManager.deploy(
      ethers.constants.AddressZero, // Will be updated
      priceOracle.address
    );
    await collateralManager.deployed();

    // Deploy Stablecoin
    const Stablecoin = await ethers.getContractFactory('Stablecoin');
    stablecoin = await Stablecoin.deploy(
      'Stablecoin USD',
      'USD',
      collateralManager.address,
      priceOracle.address,
      owner.address
    );
    await stablecoin.deployed();

    // Deploy GovernanceToken
    const GovernanceToken = await ethers.getContractFactory('GovernanceToken');
    governanceToken = await GovernanceToken.deploy(
      'Stablecoin Governance Token',
      'SGT',
      owner.address
    );
    await governanceToken.deployed();

    // Deploy SecurityManager
    const SecurityManager = await ethers.getContractFactory('SecurityManager');
    securityManager = await SecurityManager.deploy();
    await securityManager.deployed();

    // Deploy mock token
    const MockERC20 = await ethers.getContractFactory('MockERC20');
    mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
    await mockToken.deployed();
  }

  async function setupContracts() {
    // Update CollateralManager with Stablecoin address
    await collateralManager.updateStablecoin(stablecoin.address);

    // Add mock token as collateral
    await collateralManager.addCollateralToken(
      mockToken.address,
      8000, // 80% collateral factor
      8500, // 85% liquidation threshold
      800   // 8% liquidation penalty
    );

    // Set up price feed
    await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000')); // $2000 per token
  }

  describe('Complete Minting Flow', function () {
    it('Should allow complete minting process', async function () {
      // User approves collateral manager
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));

      // User adds collateral
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2') // $4000 collateral
      );

      // User mints stablecoins
      const mintAmount = ethers.utils.parseEther('2000'); // $2000 stablecoins
      await stablecoin.connect(collateralManager).mint(user1.address, mintAmount);

      // Check balances
      expect(await stablecoin.balanceOf(user1.address)).to.equal(mintAmount);
      expect(await mockToken.balanceOf(collateralManager.address)).to.equal(ethers.utils.parseEther('2'));
    });

    it('Should maintain proper collateralization ratio', async function () {
      // Add collateral
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Mint stablecoins
      const mintAmount = ethers.utils.parseEther('2000');
      await stablecoin.connect(collateralManager).mint(user1.address, mintAmount);

      // Check collateralization ratio
      const ratio = await collateralManager.getCollateralizationRatio(user1.address);
      expect(ratio).to.be.gte(15000); // At least 150%
    });
  });

  describe('Liquidation Flow', function () {
    beforeEach(async function () {
      // Set up user with collateral and debt
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      const mintAmount = ethers.utils.parseEther('2000');
      await stablecoin.connect(collateralManager).mint(user1.address, mintAmount);
    });

    it('Should allow liquidation when ratio falls below threshold', async function () {
      // Simulate price drop by updating price oracle
      await priceOracle.updatePrice(mockToken.address, ethers.utils.parseEther('1000')); // $1000 per token

      // Check if position is liquidatable
      const isLiquidatable = await collateralManager.isLiquidatable(user1.address);
      expect(isLiquidatable).to.be.true;

      // Liquidate position
      const liquidationAmount = ethers.utils.parseEther('1');
      await collateralManager.connect(user2).liquidate(
        user1.address,
        mockToken.address,
        liquidationAmount
      );

      // Check balances after liquidation
      expect(await mockToken.balanceOf(user2.address)).to.equal(liquidationAmount);
    });
  });

  describe('Governance Flow', function () {
    it('Should allow governance token holders to vote', async function () {
      // Transfer governance tokens to user
      await governanceToken.transfer(user1.address, ethers.utils.parseEther('1000'));

      // Delegate voting power
      await governanceToken.connect(user1).delegate(user1.address);

      // Check voting power
      const votingPower = await governanceToken.getVotes(user1.address);
      expect(votingPower).to.equal(ethers.utils.parseEther('1000'));
    });
  });

  describe('Security Features', function () {
    it('Should allow emergency pause', async function () {
      // Pause system
      await securityManager.enterEmergencyMode('Test emergency');

      // Check if system is paused
      expect(await securityManager.emergencyMode()).to.be.true;
    });

    it('Should enforce volume limits', async function () {
      // Set volume limits
      await securityManager.updateVolumeLimits(
        ethers.utils.parseEther('1000'), // Max daily volume
        ethers.utils.parseEther('100')   // Max single transaction
      );

      // Check if transaction is allowed
      const isAllowed = await securityManager.isTransactionAllowed(ethers.utils.parseEther('50'));
      expect(isAllowed).to.be.true;

      const isNotAllowed = await securityManager.isTransactionAllowed(ethers.utils.parseEther('150'));
      expect(isNotAllowed).to.be.false;
    });
  });

  describe('Price Oracle Integration', function () {
    it('Should provide accurate price feeds', async function () {
      const [price, timestamp] = await priceOracle.getPrice(mockToken.address);
      expect(price).to.equal(ethers.utils.parseEther('2000'));
      expect(timestamp).to.be.gt(0);
    });

    it('Should handle price updates', async function () {
      const newPrice = ethers.utils.parseEther('2500');
      await priceOracle.updatePrice(mockToken.address, newPrice);

      const [price] = await priceOracle.getPrice(mockToken.address);
      expect(price).to.equal(newPrice);
    });
  });

  describe('Fee Management', function () {
    it('Should collect fees on minting', async function () {
      // Add collateral
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      const mintAmount = ethers.utils.parseEther('1000');
      const feeRecipientBalanceBefore = await stablecoin.balanceOf(owner.address);

      await stablecoin.connect(collateralManager).mint(user1.address, mintAmount);

      const feeRecipientBalanceAfter = await stablecoin.balanceOf(owner.address);
      const feeCollected = feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore);

      expect(feeCollected).to.be.gt(0);
    });

    it('Should collect fees on burning', async function () {
      // Set up user with stablecoins
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      const mintAmount = ethers.utils.parseEther('1000');
      await stablecoin.connect(collateralManager).mint(user1.address, mintAmount);

      const feeRecipientBalanceBefore = await stablecoin.balanceOf(owner.address);
      const burnAmount = ethers.utils.parseEther('500');

      await stablecoin.connect(collateralManager).burn(user1.address, burnAmount);

      const feeRecipientBalanceAfter = await stablecoin.balanceOf(owner.address);
      const feeCollected = feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore);

      expect(feeCollected).to.be.gt(0);
    });
  });

  describe('Error Handling', function () {
    it('Should revert on insufficient collateral', async function () {
      await expect(
        stablecoin.connect(collateralManager).mint(user1.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('CollateralManager: Insufficient collateral');
    });

    it('Should revert on unauthorized access', async function () {
      await expect(
        stablecoin.connect(user1).mint(user2.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('Stablecoin: Only collateral manager');
    });

    it('Should revert when paused', async function () {
      await stablecoin.pause();

      await expect(
        stablecoin.connect(collateralManager).mint(user1.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('Pausable: paused');
    });
  });

  describe('Gas Optimization', function () {
    it('Should use reasonable gas for minting', async function () {
      // Add collateral
      await mockToken.connect(user1).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user1).addCollateral(
        user1.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      const tx = await stablecoin.connect(collateralManager).mint(user1.address, ethers.utils.parseEther('1000'));
      const receipt = await tx.wait();

      expect(receipt.gasUsed).to.be.lt(500000); // Should use less than 500k gas
    });
  });
});
