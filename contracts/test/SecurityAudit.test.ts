import { expect } from "chai";
import { ethers } from "hardhat";

describe("Security Audit — Access Control, Isolation, Fee Splits & Invariants", function () {
  async function deployStack() {
    const [
      owner,
      buyer,
      seller,
      feeRecipient,
      platformResolver,
      specialResolverA,
      specialResolverB,
      stranger,
    ] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("MockERC20");
    const token = await Token.deploy("USDC", "USDC", 6);
    await token.mint(buyer.address, ethers.parseUnits("10000", 6));

    const EscrowDeal = await ethers.getContractFactory("EscrowDeal");
    const impl = await EscrowDeal.deploy();

    const ResolverRouter = await ethers.getContractFactory("ResolverRouter");
    const router = await ResolverRouter.deploy([platformResolver.address]);
    await router.connect(owner).addSpecialResolver(specialResolverA.address);
    await router.connect(owner).addSpecialResolver(specialResolverB.address);

    const Factory = await ethers.getContractFactory("EscrowFactory");
    const factory = await Factory.deploy(
      await impl.getAddress(),
      feeRecipient.address,
      await router.getAddress(),
      await token.getAddress(),
      await token.getAddress(),
      ethers.ZeroAddress,
    );

    return {
      owner,
      buyer,
      seller,
      feeRecipient,
      platformResolver,
      specialResolverA,
      specialResolverB,
      stranger,
      token,
      impl,
      router,
      factory,
    };
  }

  async function createEscrow(
    ctx: Awaited<ReturnType<typeof deployStack>>,
    amountHuman = "100",
    optionalAgent = ethers.ZeroAddress,
  ) {
    const amount = ethers.parseUnits(amountHuman, 6);
    const fee = await ctx.factory.creationFee();
    await ctx.token.connect(ctx.buyer).approve(await ctx.factory.getAddress(), amount + fee);
    const tx = await ctx.factory
      .connect(ctx.buyer)
      .createAndFund(ctx.seller.address, await ctx.token.getAddress(), amount, optionalAgent);
    const receipt = await tx.wait();
    const created = receipt?.logs.find(
      (l: { fragment?: { name?: string } }) => l.fragment?.name === "EscrowCreated",
    );
    const escrowAddr = (created as { args: string[] }).args[0];
    const EscrowDeal = await ethers.getContractFactory("EscrowDeal");
    const escrow = EscrowDeal.attach(escrowAddr);
    return { escrow, escrowAddr, amount, fee };
  }

  it("blocks re-initialization of both the implementation contract and deployed clones", async function () {
    const ctx = await deployStack();
    const { escrow } = await createEscrow(ctx);

    await expect(
      ctx.impl.connect(ctx.stranger).initialize(
        ctx.stranger.address,
        ctx.stranger.address,
        ctx.seller.address,
        await ctx.token.getAddress(),
        100n,
        ethers.ZeroAddress,
      ),
    ).to.be.revertedWith("Already init");

    await expect(
      escrow.connect(ctx.stranger).initialize(
        ctx.stranger.address,
        ctx.stranger.address,
        ctx.seller.address,
        await ctx.token.getAddress(),
        100n,
        ethers.ZeroAddress,
      ),
    ).to.be.revertedWith("Already init");
  });

  it("enforces strict role boundaries on markFunded, submitProof, approveRelease, and cancel", async function () {
    const ctx = await deployStack();
    const { escrow } = await createEscrow(ctx);
    const proof = ethers.keccak256(ethers.toUtf8Bytes("valid-proof"));
    const wrongProof = ethers.keccak256(ethers.toUtf8Bytes("wrong-proof"));

    await expect(escrow.connect(ctx.stranger).markFunded(1n)).to.be.revertedWith("Not factory");
    await expect(escrow.connect(ctx.buyer).submitProof(proof)).to.be.revertedWith("Not seller");
    await expect(escrow.connect(ctx.stranger).submitProof(proof)).to.be.revertedWith("Not seller");
    await expect(escrow.connect(ctx.seller).submitProof(ethers.ZeroHash)).to.be.revertedWith("Empty proof");

    await escrow.connect(ctx.seller).submitProof(proof);

    await expect(escrow.connect(ctx.seller).approveRelease(proof)).to.be.revertedWith("Not buyer");
    await expect(escrow.connect(ctx.stranger).approveRelease(proof)).to.be.revertedWith("Not buyer");
    await expect(escrow.connect(ctx.buyer).approveRelease(ethers.ZeroHash)).to.be.revertedWith("Empty proof");
    await expect(escrow.connect(ctx.buyer).approveRelease(wrongProof)).to.be.revertedWith("Proof mismatch");

    await escrow.connect(ctx.buyer).approveRelease(proof);

    // Replay protection after Completed state
    await expect(escrow.connect(ctx.buyer).approveRelease(proof)).to.be.revertedWith("Invalid state");
    await expect(escrow.connect(ctx.seller).requestCancel()).to.be.revertedWith("Cannot cancel");
    await expect(escrow.connect(ctx.buyer).openDispute()).to.be.revertedWith("Invalid state");
  });

  it("splits the 10% protocol fee 50/50 with Special Resolver only when optionalAgent is set", async function () {
    const ctx = await deployStack();
    const proof = ethers.keccak256(ethers.toUtf8Bytes("partner-delivery"));

    // Standard trade (optionalAgent == 0): 100% of 10% fee -> feeRecipient
    const std = await createEscrow(ctx, "100", ethers.ZeroAddress);
    const feeBeforeStd = await ctx.token.balanceOf(ctx.feeRecipient.address);
    await std.escrow.connect(ctx.buyer).approveRelease(proof);
    expect(await ctx.token.balanceOf(ctx.feeRecipient.address) - feeBeforeStd).to.equal(
      ethers.parseUnits("10", 6),
    );
    expect(await ctx.token.balanceOf(ctx.specialResolverA.address)).to.equal(0n);

    // Partner trade (optionalAgent == specialResolverA): 50/50 split of 10% fee ($5 partner / $5 protocol)
    const partner = await createEscrow(ctx, "100", ctx.specialResolverA.address);
    const feeBeforePartner = await ctx.token.balanceOf(ctx.feeRecipient.address);
    await partner.escrow.connect(ctx.buyer).approveRelease(proof);
    expect(await ctx.token.balanceOf(ctx.specialResolverA.address)).to.equal(ethers.parseUnits("5", 6));
    expect(await ctx.token.balanceOf(ctx.feeRecipient.address) - feeBeforePartner).to.equal(
      ethers.parseUnits("5", 6),
    );
  });

  it("enforces two-tier ResolverRouter isolation: Special Resolvers cannot touch other trades", async function () {
    const ctx = await deployStack();

    const std = await createEscrow(ctx, "100", ethers.ZeroAddress);
    const partnerA = await createEscrow(ctx, "100", ctx.specialResolverA.address);
    const partnerB = await createEscrow(ctx, "100", ctx.specialResolverB.address);

    await std.escrow.connect(ctx.buyer).openDispute();
    await partnerA.escrow.connect(ctx.buyer).openDispute();
    await partnerB.escrow.connect(ctx.buyer).openDispute();

    // Special Resolver A is blocked on standard trades and Partner B's trades
    expect(await ctx.router.canResolveEscrow(ctx.specialResolverA.address, std.escrowAddr)).to.equal(false);
    expect(await ctx.router.canResolveEscrow(ctx.specialResolverA.address, partnerB.escrowAddr)).to.equal(false);
    expect(await ctx.router.canResolveEscrow(ctx.specialResolverA.address, partnerA.escrowAddr)).to.equal(true);

    await expect(
      ctx.router.connect(ctx.specialResolverA).resolveDispute(std.escrowAddr, true),
    ).to.be.revertedWith("Not authorized resolver");
    await expect(
      ctx.router.connect(ctx.specialResolverA).withdrawDispute(std.escrowAddr),
    ).to.be.revertedWith("Not authorized resolver");
    await expect(
      ctx.router.connect(ctx.specialResolverA).resolveDispute(partnerB.escrowAddr, true),
    ).to.be.revertedWith("Not authorized resolver");

    // Unauthorized direct call to escrow.resolveDispute fails
    await expect(partnerA.escrow.connect(ctx.specialResolverA).resolveDispute(true)).to.be.revertedWith(
      "Not resolver",
    );
    await expect(
      ctx.router.connect(ctx.stranger).resolveDispute(partnerA.escrowAddr, true),
    ).to.be.revertedWith("Not authorized resolver");

    // Special Resolver A CAN resolve its own referred trade (seller favor splits 10% fee 50/50)
    const partnerABefore = await ctx.token.balanceOf(ctx.specialResolverA.address);
    await ctx.router.connect(ctx.specialResolverA).resolveDispute(partnerA.escrowAddr, false);
    expect(await partnerA.escrow.state()).to.equal(6n); // Resolved
    expect(await ctx.token.balanceOf(ctx.specialResolverA.address) - partnerABefore).to.equal(
      ethers.parseUnits("5", 6),
    );

    // Platform resolver can resolve both standard and partner trades
    await ctx.router.connect(ctx.platformResolver).resolveDispute(std.escrowAddr, true);
    await ctx.router.connect(ctx.platformResolver).resolveDispute(partnerB.escrowAddr, true);
    expect(await std.escrow.state()).to.equal(6n);
    expect(await partnerB.escrow.state()).to.equal(6n);
  });

  it("restores exact prior state on dispute withdrawal and blocks non-opener/non-resolver", async function () {
    const ctx = await deployStack();
    const { escrow, escrowAddr } = await createEscrow(ctx, "100", ctx.specialResolverA.address);

    const proof = ethers.keccak256(ethers.toUtf8Bytes("proof-before-dispute"));
    await escrow.connect(ctx.seller).submitProof(proof);
    expect(await escrow.state()).to.equal(2n); // InProgress

    await escrow.connect(ctx.buyer).openDispute();
    expect(await escrow.state()).to.equal(5n); // Disputed

    // Seller did not open the dispute -> cannot withdraw
    await expect(escrow.connect(ctx.seller).withdrawDispute()).to.be.revertedWith("Not authorized");

    // Scoped special resolver can withdraw -> returns to InProgress (2)
    await ctx.router.connect(ctx.specialResolverA).withdrawDispute(escrowAddr);
    expect(await escrow.state()).to.equal(2n);
    expect(await escrow.disputeOpener()).to.equal(ethers.ZeroAddress);
  });

  it("enforces owner-only factory & router admin controls and supports emergency token delisting without freezing active escrows", async function () {
    const ctx = await deployStack();
    const tokenAddr = await ctx.token.getAddress();

    // Non-owner cannot mutate factory or router
    await expect(ctx.factory.connect(ctx.stranger).setToken(tokenAddr, false)).to.be.reverted;
    await expect(ctx.factory.connect(ctx.stranger).setResolver(ctx.stranger.address)).to.be.reverted;
    await expect(ctx.factory.connect(ctx.stranger).setFeeRecipient(ctx.stranger.address)).to.be.reverted;
    await expect(ctx.router.connect(ctx.stranger).addResolver(ctx.stranger.address)).to.be.reverted;

    // Create an active escrow before emergency token halt
    const active = await createEscrow(ctx, "50", ethers.ZeroAddress);

    // Emergency protection: delisting token blocks NEW escrows immediately
    await ctx.factory.connect(ctx.owner).setToken(tokenAddr, false);
    await ctx.token.connect(ctx.buyer).approve(await ctx.factory.getAddress(), ethers.parseUnits("51", 6));
    await expect(
      ctx.factory.connect(ctx.buyer).createAndFund(ctx.seller.address, tokenAddr, ethers.parseUnits("50", 6), ethers.ZeroAddress),
    ).to.be.revertedWith("Token not allowed");

    // Existing active escrow remains non-custodial and can still settle normally
    const proof = ethers.keccak256(ethers.toUtf8Bytes("settle-during-halt"));
    await active.escrow.connect(ctx.buyer).approveRelease(proof);
    expect(await active.escrow.state()).to.equal(3n); // Completed
  });

  it("revoked resolver immediately loses authority on ResolverRouter", async function () {
    const ctx = await deployStack();
    const { escrow, escrowAddr } = await createEscrow(ctx, "100", ctx.specialResolverA.address);
    await escrow.connect(ctx.buyer).openDispute();

    await ctx.router.connect(ctx.owner).removeSpecialResolver(ctx.specialResolverA.address);
    await expect(
      ctx.router.connect(ctx.specialResolverA).resolveDispute(escrowAddr, true),
    ).to.be.revertedWith("Not authorized resolver");
  });
});
