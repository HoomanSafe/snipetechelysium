export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
] as const;

export const SNIPETECH_ROUTER_ABI = [
  'function snipeExactHypeForTokens(address tokenOut, uint256 amountOutMin, uint256 deadline, bool antiMevProtection) payable returns (uint256 amountOut)',
  'function sellTokensForExactHype(address tokenIn, uint256 amountIn, uint256 amountHypeMin, uint256 deadline) returns (uint256 amountHypeOut)',
  'function createLimitOrder(address token, bool isBuy, uint256 triggerPriceHype, uint256 amountIn, uint256 slippageBps) payable returns (uint256 orderId)',
  'function cancelLimitOrder(uint256 orderId) external',
  'function simulateTokenSafety(address token) view returns (bool isTradable, uint256 buyTaxBps, uint256 sellTaxBps, uint256 estimatedGas)',
  'function protocolFeeBps() view returns (uint256)',
  'function stakingVault() view returns (address)',
  'event SnipeExecuted(address indexed user, address indexed tokenOut, uint256 hypeSpent, uint256 tokensReceived, uint256 feeHype)',
  'event LimitOrderCreated(uint256 indexed orderId, address indexed owner, address indexed token, bool isBuy, uint256 triggerPriceHype)',
] as const;

export const SNIPETECH_STAKING_ABI = [
  'function stake(uint256 amount) external',
  'function unstake(uint256 amount) external',
  'function claimHypeRewards() external',
  'function pendingHypeRewards(address account) view returns (uint256)',
  'function stakedBalance(address account) view returns (uint256)',
  'function totalStaked() view returns (uint256)',
  'function totalHypeDistributed() view returns (uint256)',
  'function stakingToken() view returns (address)',
  'event Staked(address indexed user, uint256 amount)',
  'event Unstaked(address indexed user, uint256 amount)',
  'event RewardsClaimed(address indexed user, uint256 hypeAmount)',
] as const;
