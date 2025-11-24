// SPDX-License-Identifier: Apache-2.0
/**
 * Copyright (c) 2025 Moneterea Limited
 * Copyright (c) 2018-2024 Circle Internet Financial Limited
 *
 * Based on Circle's FiatToken implementation
 * Licensed under the Apache License, Version 2.0
 */

pragma solidity 0.6.12;

import "./v2/FiatTokenV2_2.sol";

/**
 * @title StableGhanaCedis
 * @dev Ghana Cedis (sGHS) stablecoin backed 1:1 with Ghana Cedis
 * 
 * Features:
 * - ERC-20 compliant
 * - Upgradeable (proxy pattern)
 * - Pausable
 * - Blacklistable
 * - Multiple minter support with allowances
 * - Permit (EIP-2612) for gasless approvals
 * - Transfer with authorization (EIP-3009)
 */
contract StableGhanaCedis is FiatTokenV2_2 {
    // All functionality inherited from FiatTokenV2_2
}