// This file contains Solidity code. Please move the following contract to a `.sol` file:

/*
pragma solidity ^0.8.0;

import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract SGHSPriceOracle {
    AggregatorV3Interface public ghsUsdFeed;

    constructor(address _ghsUsdFeed) {
        ghsUsdFeed = AggregatorV3Interface(_ghsUsdFeed);
    }

    function getSGHSUSDPrice() external view returns (int256 price) {
        (, int256 ghsUsdPrice, , ,) = ghsUsdFeed.latestRoundData();
        return ghsUsdPrice;
    }

    function getSGHSGHSPrice() external pure returns (int256 price) {
        return 100;
    }
}
*/