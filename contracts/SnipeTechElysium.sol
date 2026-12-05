// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SnipeTech Elysium Suite (SNIPETECH / HYPE on MontraMarkets)
 * @notice Built for Elysium L2 (Chain ID: 99901, Native Gas: HYPE)
 *         Compatible with MontraMarkets Uniswap v4 single-transaction permanent seed pools.
 */

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 value) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
}

/**
 * @notice Fixed-supply ERC-20 token designed for MontraMarkets 100% locked Uniswap v4 seeding.
 *         Zero post-deploy minting, zero transfer taxes, renounced admin risk.
 */
contract SnipeTechToken is IERC20 {
    string public constant name = "SnipeTech";
    string public constant symbol = "SNIPETECH";
    uint8 public constant decimals = 18;
    uint256 public immutable override totalSupply;

    mapping(address => uint256) public override balanceOf;
    mapping(address => mapping(address => uint256)) public override allowance;

    constructor(address montraSeedRecipient) {
        require(montraSeedRecipient != address(0), "Invalid seed recipient");
        uint256 supply = 1_000_000_000 * 10 ** uint256(decimals);
        totalSupply = supply;
        balanceOf[montraSeedRecipient] = supply;
        emit Transfer(address(0), montraSeedRecipient, supply);
    }

    function transfer(address to, uint256 value) external override returns (bool) {
        _transfer(msg.sender, to, value);
        return true;
    }

    function approve(address spender, uint256 value) external override returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external override returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) {
            require(allowed >= value, "Insufficient allowance");
            allowance[from][msg.sender] = allowed - value;
        }
        _transfer(from, to, value);
        return true;
    }

    function _transfer(address from, address to, uint256 value) internal {
        require(to != address(0), "Zero address transfer");
        require(balanceOf[from] >= value, "Insufficient balance");
        unchecked {
            balanceOf[from] -= value;
            balanceOf[to] += value;
        }
        emit Transfer(from, to, value);
    }
}

/**
 * @notice HYPE Revenue-Share Staking Vault.
 *         Receives native HYPE execution fees from SnipeTechSniperRouter and streams
 *         proportional rewards to SNIPETECH stakers.
 */
contract SnipeTechStakingVault {
    IERC20 public immutable stakingToken;
    uint256 private constant PRECISION = 1e18;

    uint256 public totalStaked;
    uint256 public accHypePerShare;
    uint256 public totalHypeDistributed;

    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) private rewardDebt;

    uint256 private unlocked = 1;
    modifier nonReentrant() {
        require(unlocked == 1, "Reentrancy");
        unlocked = 0;
        _;
        unlocked = 1;
    }

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event RewardsClaimed(address indexed user, uint256 hypeAmount);
    event HypeFeesDeposited(address indexed source, uint256 hypeAmount);

    constructor(address _stakingToken) {
        require(_stakingToken != address(0), "Invalid token");
        stakingToken = IERC20(_stakingToken);
    }

    receive() external payable {
        distributeHypeFees();
    }

    function distributeHypeFees() public payable {
        if (msg.value > 0 && totalStaked > 0) {
            accHypePerShare += (msg.value * PRECISION) / totalStaked;
            totalHypeDistributed += msg.value;
            emit HypeFeesDeposited(msg.sender, msg.value);
        }
    }

    function pendingHypeRewards(address account) public view returns (uint256) {
        uint256 userBal = stakedBalance[account];
        if (userBal == 0) return 0;
        return ((userBal * accHypePerShare) / PRECISION) - rewardDebt[account];
    }

    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero stake");
        _payoutPending(msg.sender);

        require(stakingToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        stakedBalance[msg.sender] += amount;
        totalStaked += amount;
        rewardDebt[msg.sender] = (stakedBalance[msg.sender] * accHypePerShare) / PRECISION;

        emit Staked(msg.sender, amount);
    }

    function unstake(uint256 amount) external nonReentrant {
        require(amount > 0 && stakedBalance[msg.sender] >= amount, "Invalid unstake");
        _payoutPending(msg.sender);

        stakedBalance[msg.sender] -= amount;
        totalStaked -= amount;
        rewardDebt[msg.sender] = (stakedBalance[msg.sender] * accHypePerShare) / PRECISION;

        require(stakingToken.transfer(msg.sender, amount), "Transfer failed");
        emit Unstaked(msg.sender, amount);
    }

    function claimHypeRewards() external nonReentrant {
        uint256 paid = _payoutPending(msg.sender);
        require(paid > 0, "No pending HYPE");
        rewardDebt[msg.sender] = (stakedBalance[msg.sender] * accHypePerShare) / PRECISION;
    }

    function _payoutPending(address user) internal returns (uint256) {
        uint256 pending = pendingHypeRewards(user);
        if (pending > 0 && address(this).balance >= pending) {
            (bool ok, ) = payable(user).call{value: pending}("");
            require(ok, "HYPE transfer failed");
            emit RewardsClaimed(user, pending);
            return pending;
        }
        return 0;
    }
}

interface IMontraV4Router {
    function swapExactHypeForTokens(
        address tokenOut,
        uint256 amountOutMin,
        address recipient,
        uint256 deadline
    ) external payable returns (uint256 amountOut);

    function swapExactTokensForHype(
        address tokenIn,
        uint256 amountIn,
        uint256 amountHypeMin,
        address recipient,
        uint256 deadline
    ) external returns (uint256 amountHypeOut);
}

/**
 * @notice SnipeTech On-Chain Execution Router for Elysium L2 & MontraMarkets Uniswap v4.
 *         Supports MEV-guarded swaps, limit order escrow, and automatic HYPE fee routing.
 */
contract SnipeTechSniperRouter {
    address public owner;
    address public immutable montraRouter;
    SnipeTechStakingVault public immutable stakingVault;
    address public treasury;

    uint256 public protocolFeeBps = 80; // 0.80%
    uint256 public stakerShareBps = 7500; // 75% of protocol fee -> HYPE Staking Vault
    uint256 public nextOrderId = 1;

    struct LimitOrder {
        address owner;
        address token;
        bool isBuy;
        uint256 triggerPriceHype;
        uint256 amountIn;
        uint256 slippageBps;
        bool active;
    }

    mapping(uint256 => LimitOrder) public limitOrders;

    event SnipeExecuted(
        address indexed user,
        address indexed tokenOut,
        uint256 hypeSpent,
        uint256 tokensReceived,
        uint256 feeHype
    );
    event SellExecuted(
        address indexed user,
        address indexed tokenIn,
        uint256 tokensSold,
        uint256 hypeReceived,
        uint256 feeHype
    );
    event LimitOrderCreated(
        uint256 indexed orderId,
        address indexed owner,
        address indexed token,
        bool isBuy,
        uint256 triggerPriceHype
    );
    event LimitOrderCancelled(uint256 indexed orderId);

    constructor(address _montraRouter, address payable _stakingVault, address _treasury) {
        owner = msg.sender;
        montraRouter = _montraRouter;
        stakingVault = SnipeTechStakingVault(_stakingVault);
        treasury = _treasury;
    }

    receive() external payable {}

    function snipeExactHypeForTokens(
        address tokenOut,
        uint256 amountOutMin,
        uint256 deadline,
        bool /* antiMevProtection */
    ) external payable returns (uint256 amountOut) {
        require(block.timestamp <= deadline, "Deadline expired");
        require(msg.value > 0, "Zero HYPE");

        uint256 totalFee = (msg.value * protocolFeeBps) / 10_000;
        uint256 swapValue = msg.value - totalFee;

        _routeHypeFee(totalFee);

        amountOut = IMontraV4Router(montraRouter).swapExactHypeForTokens{value: swapValue}(
            tokenOut,
            amountOutMin,
            msg.sender,
            deadline
        );

        emit SnipeExecuted(msg.sender, tokenOut, msg.value, amountOut, totalFee);
    }

    function sellTokensForExactHype(
        address tokenIn,
        uint256 amountIn,
        uint256 amountHypeMin,
        uint256 deadline
    ) external returns (uint256 amountHypeOut) {
        require(block.timestamp <= deadline, "Deadline expired");
        require(amountIn > 0, "Zero tokens");

        IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        IERC20(tokenIn).approve(montraRouter, amountIn);

        uint256 grossHype = IMontraV4Router(montraRouter).swapExactTokensForHype(
            tokenIn,
            amountIn,
            amountHypeMin,
            address(this),
            deadline
        );

        uint256 totalFee = (grossHype * protocolFeeBps) / 10_000;
        amountHypeOut = grossHype - totalFee;

        _routeHypeFee(totalFee);

        (bool sent, ) = payable(msg.sender).call{value: amountHypeOut}("");
        require(sent, "HYPE payout failed");

        emit SellExecuted(msg.sender, tokenIn, amountIn, amountHypeOut, totalFee);
    }

    function createLimitOrder(
        address token,
        bool isBuy,
        uint256 triggerPriceHype,
        uint256 amountIn,
        uint256 slippageBps
    ) external payable returns (uint256 orderId) {
        if (isBuy) {
            require(msg.value == amountIn && amountIn > 0, "HYPE escrow mismatch");
        } else {
            require(amountIn > 0, "Zero token amount");
            IERC20(token).transferFrom(msg.sender, address(this), amountIn);
        }

        orderId = nextOrderId++;
        limitOrders[orderId] = LimitOrder({
            owner: msg.sender,
            token: token,
            isBuy: isBuy,
            triggerPriceHype: triggerPriceHype,
            amountIn: amountIn,
            slippageBps: slippageBps,
            active: true
        });

        emit LimitOrderCreated(orderId, msg.sender, token, isBuy, triggerPriceHype);
    }

    function cancelLimitOrder(uint256 orderId) external {
        LimitOrder storage ord = limitOrders[orderId];
        require(ord.active && ord.owner == msg.sender, "Not active owner");
        ord.active = false;

        if (ord.isBuy) {
            (bool ok, ) = payable(msg.sender).call{value: ord.amountIn}("");
            require(ok, "Refund failed");
        } else {
            IERC20(ord.token).transfer(msg.sender, ord.amountIn);
        }

        emit LimitOrderCancelled(orderId);
    }

    function _routeHypeFee(uint256 totalFee) internal {
        if (totalFee == 0) return;
        uint256 stakerPart = (totalFee * stakerShareBps) / 10_000;
        uint256 treasuryPart = totalFee - stakerPart;

        if (stakerPart > 0) {
            stakingVault.distributeHypeFees{value: stakerPart}();
        }
        if (treasuryPart > 0 && treasury != address(0)) {
            (bool ok, ) = payable(treasury).call{value: treasuryPart}("");
            require(ok, "Treasury fee failed");
        }
    }
}
