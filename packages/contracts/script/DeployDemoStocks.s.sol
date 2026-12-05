// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice A test token with a fixed supply and no backing or redemption rights.
contract DemoStock is ERC20 {
    constructor(string memory name_, string memory symbol_, address holder) ERC20(name_, symbol_) {
        _mint(holder, 10_000 ether);
    }
}

contract DeployDemoStocks is Script {
    error UnsupportedChain(uint256 chainId);

    function run() external {
        if (block.chainid != 84532 && block.chainid != 31337) revert UnsupportedChain(block.chainid);
        uint256 key = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address holder = vm.addr(key);
        vm.startBroadcast(key);
        DemoStock nvda = new DemoStock("NVIDIA (Demo)", "tNVDA", holder);
        DemoStock aapl = new DemoStock("Apple (Demo)", "tAAPL", holder);
        DemoStock msft = new DemoStock("Microsoft (Demo)", "tMSFT", holder);
        vm.stopBroadcast();
        console.log("tNVDA:", address(nvda));
        console.log("tAAPL:", address(aapl));
        console.log("tMSFT:", address(msft));
    }
}
