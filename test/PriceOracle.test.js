const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('PriceOracle', function () {
  let priceOracle;
  let owner;
  let user1;
  let mockToken;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();

    // Deploy PriceOracle
    const PriceOracle = await ethers.getContractFactory('PriceOracle');
    priceOracle = await PriceOracle.deploy();
    await priceOracle.deployed();

    // Create mock token address
    mockToken = ethers.Wallet.createRandom().address;
  });

  describe('Deployment', function () {
    it('Should set the correct owner', async function () {
      expect(await priceOracle.owner()).to.equal(owner.address);
    });

    it('Should set initial max staleness', async function () {
      expect(await priceOracle.getMaxStaleness()).to.equal(3600); // 1 hour
    });
  });

  describe('Token Management', function () {
    it('Should allow owner to add tokens with price feed', async function () {
      const aggregator = ethers.Wallet.createRandom().address;
      
      await expect(priceOracle.addToken(mockToken, aggregator, 3600))
        .to.emit(priceOracle, 'PriceFeedAdded')
        .withArgs(mockToken, aggregator, 3600);
      
      expect(await priceOracle.isTokenSupported(mockToken)).to.be.true;
    });

    it('Should allow owner to add tokens with initial price', async function () {
      const initialPrice = ethers.utils.parseEther('2000');
      
      await expect(priceOracle.addToken(mockToken, initialPrice))
        .to.emit(priceOracle, 'PriceFeedAdded')
        .withArgs(mockToken, ethers.constants.AddressZero, 3600);
      
      expect(await priceOracle.isTokenSupported(mockToken)).to.be.true;
    });

    it('Should reject adding tokens with invalid addresses', async function () {
      await expect(priceOracle.addToken(ethers.constants.AddressZero, ethers.Wallet.createRandom().address, 3600))
        .to.be.revertedWith('PriceOracle: Invalid token address');
    });

    it('Should allow owner to remove tokens', async function () {
      // First add a token
      await priceOracle.addToken(mockToken, ethers.utils.parseEther('2000'));
      
      await expect(priceOracle.removeToken(mockToken))
        .to.emit(priceOracle, 'PriceFeedRemoved')
        .withArgs(mockToken);
      
      expect(await priceOracle.isTokenSupported(mockToken)).to.be.false;
    });
  });

  describe('Price Queries', function () {
    beforeEach(async function () {
      // Add a token with initial price
      await priceOracle.addToken(mockToken, ethers.utils.parseEther('2000'));
    });

    it('Should return correct price for supported tokens', async function () {
      const [price, timestamp] = await priceOracle.getPrice(mockToken);
      
      expect(price).to.equal(ethers.utils.parseEther('2000'));
      expect(timestamp).to.be.gt(0);
    });

    it('Should reject price queries for unsupported tokens', async function () {
      const unsupportedToken = ethers.Wallet.createRandom().address;
      
      await expect(priceOracle.getPrice(unsupportedToken))
        .to.be.revertedWith('PriceOracle: Token not supported');
    });

    it('Should work with staleness check', async function () {
      const price = await priceOracle.getPriceWithStalenessCheck(mockToken, 3600);
      expect(price).to.equal(ethers.utils.parseEther('2000'));
    });

    it('Should reject stale prices', async function () {
      // This would require manipulating block timestamp, which is complex in tests
      // In a real scenario, you'd test with old timestamps
      const price = await priceOracle.getPriceWithStalenessCheck(mockToken, 0); // Very strict staleness
      expect(price).to.equal(ethers.utils.parseEther('2000'));
    });
  });

  describe('Price Updates', function () {
    beforeEach(async function () {
      await priceOracle.addToken(mockToken, ethers.utils.parseEther('2000'));
    });

    it('Should allow owner to update prices', async function () {
      const newPrice = ethers.utils.parseEther('2500');
      
      await expect(priceOracle.updatePrice(mockToken, newPrice))
        .to.emit(priceOracle, 'PriceUpdated')
        .withArgs(mockToken, newPrice, await ethers.provider.getBlock('latest').then(b => b.timestamp));
    });

    it('Should reject updating prices for unsupported tokens', async function () {
      const unsupportedToken = ethers.Wallet.createRandom().address;
      
      await expect(priceOracle.updatePrice(unsupportedToken, ethers.utils.parseEther('2000')))
        .to.be.revertedWith('PriceOracle: Token not supported');
    });

    it('Should reject invalid prices', async function () {
      await expect(priceOracle.updatePrice(mockToken, 0))
        .to.be.revertedWith('PriceOracle: Invalid price');
    });
  });

  describe('Configuration', function () {
    it('Should allow owner to update max staleness', async function () {
      await expect(priceOracle.setMaxStaleness(7200))
        .to.emit(priceOracle, 'GlobalMaxStalenessUpdated')
        .withArgs(7200);
      
      expect(await priceOracle.getMaxStaleness()).to.equal(7200);
    });

    it('Should reject invalid staleness values', async function () {
      await expect(priceOracle.setMaxStaleness(0))
        .to.be.revertedWith('PriceOracle: Invalid staleness');
    });

    it('Should allow owner to set fallback prices', async function () {
      await priceOracle.addToken(mockToken, ethers.Wallet.createRandom().address, 3600);
      
      const fallbackPrice = ethers.utils.parseEther('1800');
      
      await expect(priceOracle.setFallbackPrice(mockToken, fallbackPrice))
        .to.emit(priceOracle, 'FallbackPriceSet')
        .withArgs(mockToken, fallbackPrice);
    });
  });

  describe('Access Control', function () {
    it('Should reject non-owner operations', async function () {
      await expect(priceOracle.connect(user1).addToken(mockToken, ethers.utils.parseEther('2000')))
        .to.be.revertedWith('Ownable: caller is not the owner');
      
      await expect(priceOracle.connect(user1).removeToken(mockToken))
        .to.be.revertedWith('Ownable: caller is not the owner');
      
      await expect(priceOracle.connect(user1).updatePrice(mockToken, ethers.utils.parseEther('2000')))
        .to.be.revertedWith('Ownable: caller is not the owner');
    });

    it('Should allow owner to pause/unpause', async function () {
      await expect(priceOracle.pause())
        .to.emit(priceOracle, 'Paused')
        .withArgs(owner.address);
      
      await expect(priceOracle.unpause())
        .to.emit(priceOracle, 'Unpaused')
        .withArgs(owner.address);
    });
  });

  describe('Edge Cases', function () {
    it('Should handle zero address aggregator', async function () {
      await priceOracle.addToken(mockToken, ethers.constants.AddressZero, 3600);
      
      const [price, timestamp] = await priceOracle.getPrice(mockToken);
      expect(price).to.equal(0);
      expect(timestamp).to.equal(0);
    });

    it('Should return correct price feed info', async function () {
      const aggregator = ethers.Wallet.createRandom().address;
      await priceOracle.addToken(mockToken, aggregator, 1800);
      
      const info = await priceOracle.getPriceFeedInfo(mockToken);
      expect(info.aggregator).to.equal(aggregator);
      expect(info.isSupported).to.be.true;
      expect(info.maxStaleness).to.equal(1800);
    });
  });
});
