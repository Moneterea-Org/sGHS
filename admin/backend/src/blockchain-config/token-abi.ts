// ERC20 ABI
export const ERC20_ABI = [
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function burn(uint256 amount) returns (bool)',
  'function burnFrom(address account, uint256 amount) returns (bool)',
  'function mint(address to, uint256 amount) returns (bool)',
];
