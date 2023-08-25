const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('Security Tests', function () {
  let stablecoin;
  let collateralManager;
  let priceOracle;
  let governanceToken;
  let governance;
  let securityManager;
  let owner;
  let attacker;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, attacker, user1, user2] = await ethers.getSigners();

    // Deploy contracts
    await deployContracts();
    await setupContracts();
  });

  async function deployContracts() {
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

    const GovernanceToken = await ethers.getContractFactory('GovernanceToken');
    governanceToken = await GovernanceToken.deploy(
      'Stablecoin Governance Token',
      'SGT',
      owner.address
    );
    await governanceToken.deployed();

    const SecurityManager = await ethers.getContractFactory('SecurityManager');
    securityManager = await SecurityManager.deploy();
    await securityManager.deployed();
  }

  async function setupContracts() {
    await collateralManager.updateStablecoin(stablecoin.address);
  }

  describe('Access Control', function () {
    it('Should prevent unauthorized minting', async function () {
      await expect(
        stablecoin.connect(attacker).mint(attacker.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('Stablecoin: Only collateral manager');
    });

    it('Should prevent unauthorized burning', async function () {
      await expect(
        stablecoin.connect(attacker).burn(attacker.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('Stablecoin: Only collateral manager');
    });

    it('Should prevent unauthorized collateral management', async function () {
      await expect(
        collateralManager.connect(attacker).addCollateralToken(
          attacker.address,
          8000,
          8500,
          800
        )
      ).to.be.revertedWith('CollateralManager: Only owner');
    });

    it('Should prevent unauthorized price oracle updates', async function () {
      await expect(
        priceOracle.connect(attacker).updatePrice(attacker.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('PriceOracle: Only owner');
    });
  });

  describe('Reentrancy Protection', function () {
    it('Should prevent reentrancy attacks on minting', async function () {
      // Deploy malicious contract
      const MaliciousContract = await ethers.getContractFactory('MaliciousContract');
      const malicious = await MaliciousContract.deploy(stablecoin.address);
      await malicious.deployed();

      await expect(
        malicious.attack()
      ).to.be.revertedWith('ReentrancyGuard: reentrant call');
    });

    it('Should prevent reentrancy attacks on burning', async function () {
      const MaliciousContract = await ethers.getContractFactory('MaliciousContract');
      const malicious = await MaliciousContract.deploy(stablecoin.address);
      await malicious.deployed();

      await expect(
        malicious.attackBurn()
      ).to.be.revertedWith('ReentrancyGuard: reentrant call');
    });
  });

  describe('Integer Overflow/Underflow', function () {
    it('Should prevent integer overflow in minting', async function () {
      const maxUint256 = ethers.constants.MaxUint256;
      
      await expect(
        stablecoin.connect(collateralManager).mint(attacker.address, maxUint256)
      ).to.be.revertedWith('SafeMath: addition overflow');
    });

    it('Should prevent integer underflow in burning', async function () {
      await expect(
        stablecoin.connect(collateralManager).burn(attacker.address, ethers.utils.parseEther('1'))
      ).to.be.revertedWith('SafeMath: subtraction underflow');
    });

    it('Should prevent integer overflow in collateral calculations', async function () {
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

      // Try to add maximum possible collateral
      await mockToken.connect(attacker).approve(collateralManager.address, maxUint256);
      
      await expect(
        collateralManager.connect(attacker).addCollateral(
          attacker.address,
          mockToken.address,
          maxUint256
        )
      ).to.be.revertedWith('SafeMath: addition overflow');
    });
  });

  describe('Price Manipulation', function () {
    it('Should prevent price manipulation attacks', async function () {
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

      // Attacker tries to manipulate price
      await expect(
        priceOracle.connect(attacker).updatePrice(mockToken.address, ethers.utils.parseEther('0.01'))
      ).to.be.revertedWith('PriceOracle: Only owner');
    });

    it('Should validate price updates', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await priceOracle.addToken(mockToken.address, ethers.utils.parseEther('2000'));

      // Try to set invalid price
      await expect(
        priceOracle.updatePrice(mockToken.address, 0)
      ).to.be.revertedWith('PriceOracle: Invalid price');
    });
  });

  describe('Collateral Manipulation', function () {
    it('Should prevent collateral factor manipulation', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await expect(
        collateralManager.connect(attacker).updateCollateralToken(
          mockToken.address,
          10000, // 100% collateral factor
          8500,
          800
        )
      ).to.be.revertedWith('CollateralManager: Only owner');
    });

    it('Should validate collateral factors', async function () {
      const MockERC20 = await ethers.getContractFactory('MockERC20');
      const mockToken = await MockERC20.deploy('Mock Token', 'MTK', ethers.utils.parseEther('1000000'));
      await mockToken.deployed();

      await expect(
        collateralManager.addCollateralToken(
          mockToken.address,
          10001, // Invalid collateral factor
          8500,
          800
        )
      ).to.be.revertedWith('CollateralManager: Invalid collateral factor');
    });
  });

  describe('Governance Attacks', function () {
    it('Should prevent governance token manipulation', async function () {
      await expect(
        governanceToken.connect(attacker).mint(attacker.address, ethers.utils.parseEther('1000000'))
      ).to.be.revertedWith('GovernanceToken: Only owner');
    });

    it('Should prevent unauthorized governance proposals', async function () {
      await expect(
        governance.connect(attacker).propose(
          [stablecoin.address],
          [0],
          ['transferOwnership(address)'],
          [ethers.utils.defaultAbiCoder.encode(['address'], [attacker.address])],
          'Malicious proposal'
        )
      ).to.be.revertedWith('Governance: Insufficient voting power');
    });
  });

  describe('Emergency Controls', function () {
    it('Should allow emergency pause', async function () {
      await securityManager.enterEmergencyMode('Security breach detected');
      expect(await securityManager.emergencyMode()).to.be.true;
    });

    it('Should prevent operations during emergency', async function () {
      await securityManager.enterEmergencyMode('Emergency');
      
      await expect(
        stablecoin.connect(collateralManager).mint(user1.address, ethers.utils.parseEther('1000'))
      ).to.be.revertedWith('SecurityManager: Emergency mode active');
    });

    it('Should allow emergency recovery', async function () {
      await securityManager.enterEmergencyMode('Emergency');
      await securityManager.exitEmergencyMode();
      expect(await securityManager.emergencyMode()).to.be.false;
    });
  });

  describe('Volume Limits', function () {
    it('Should enforce daily volume limits', async function () {
      await securityManager.updateVolumeLimits(
        ethers.utils.parseEther('1000'), // Max daily volume
        ethers.utils.parseEther('100')   // Max single transaction
      );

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

      const user = user1;
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Try to mint more than daily limit
      await expect(
        stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('2000'))
      ).to.be.revertedWith('SecurityManager: Daily volume limit exceeded');
    });

    it('Should enforce single transaction limits', async function () {
      await securityManager.updateVolumeLimits(
        ethers.utils.parseEther('10000'), // Max daily volume
        ethers.utils.parseEther('100')    // Max single transaction
      );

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

      const user = user1;
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Try to mint more than single transaction limit
      await expect(
        stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('200'))
      ).to.be.revertedWith('SecurityManager: Single transaction limit exceeded');
    });
  });

  describe('Front-running Protection', function () {
    it('Should prevent front-running attacks on liquidations', async function () {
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

      const user = user1;
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      await stablecoin.connect(collateralManager).mint(user.address, ethers.utils.parseEther('2000'));

      // Simulate price drop
      await priceOracle.updatePrice(mockToken.address, ethers.utils.parseEther('1000'));

      // Attacker tries to front-run liquidation
      await expect(
        collateralManager.connect(attacker).liquidate(
          user.address,
          mockToken.address,
          ethers.utils.parseEther('1')
        )
      ).to.be.revertedWith('CollateralManager: Insufficient stablecoin balance');
    });
  });

  describe('Flash Loan Attacks', function () {
    it('Should prevent flash loan attacks on collateralization', async function () {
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

      const user = user1;
      await mockToken.connect(user).approve(collateralManager.address, ethers.utils.parseEther('10'));
      await collateralManager.connect(user).addCollateral(
        user.address,
        mockToken.address,
        ethers.utils.parseEther('2')
      );

      // Check that collateralization ratio is properly calculated
      const ratio = await collateralManager.getCollateralizationRatio(user.address);
      expect(ratio).to.be.gte(15000); // At least 150%
    });
  });
});
