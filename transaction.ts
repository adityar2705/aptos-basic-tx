import { Account, Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";

async function main(){
    //initialize the new Aptos client
    const config = new AptosConfig({network : Network.DEVNET});
    const aptos = new Aptos(config);

    //accounts
    const alice = Account.generate();
    const bob = Account.generate();

    console.log("Alice's address : ", alice.accountAddress);

    //funding accounts for the devnet faucet
    await aptos.fundAccount({
        accountAddress : alice.accountAddress,
        amount : 100_000_000 // 1 APT = 100000000 Octas
    });
    console.log("Accounts funded successfully!");

    //check initial balances
    let aliceBalance = await aptos.getAccountAPTAmount({
        accountAddress : alice.accountAddress
    })
    console.log("Alice's initial balance : ", aliceBalance);

    //building a transaction
    const transaction = await aptos.transaction.build.simple({
        sender : alice.accountAddress,
        data : {
            function : "0x1::aptos_account::transfer",
            functionArguments : [bob.accountAddress, 1000], //transfer 1000 Octas to Bob
        }
    });

    //getting raw transaction data
    const rawTxn = transaction.rawTransaction;
    console.log(`Sender: ${rawTxn.sender}`);
    console.log(`Sequence Number: ${rawTxn.sequence_number}`);
    console.log(`Max Gas Amount: ${rawTxn.max_gas_amount}`);
    console.log(`Gas Unit Price: ${rawTxn.gas_unit_price}`);
    console.log(`Expiration Timestamp: ${new Date(Number(rawTxn.expiration_timestamp_secs)*1000).toISOString()}`)

    //simulate the transaction
    const [simulationResult] = await aptos.transaction.simulate.simple({
        signerPublicKey : alice.publicKey,
        transaction 
    });

    //get the gas used and gas unit pricer
    const gasUsed = parseInt(simulationResult.gas_used);
    const gasUnitPrice = parseInt(simulationResult.gas_unit_price);
    console.log(`Estimated gas units: ${gasUsed}`);
    console.log(`Estimated gas cost: ${gasUsed * gasUnitPrice} octas`);

    //sign the transaction -> this becomes the sender authenticator to further submit the transactionx
    const senderAuthenticator = aptos.transaction.sign({
        signer : alice,
        transaction
    })
    console.log("Transaction signed successfully!")

    //submitting the transaction
    const pendingTransaction = await aptos.transaction.submit.simple({
        senderAuthenticator : senderAuthenticator, 
        transaction : transaction, 
    });
    console.log(`Transaction submitted with the hash: ${pendingTransaction.hash}`)

    //waiting for transaction to submit
    const result = await aptos.waitForTransaction({
        transactionHash : pendingTransaction.hash
    })
    console.log(`Transaction completed with status: ${result.success ? "SUCCESS" : "FAILURE"}`);
    console.log(`Gas used for the transaction: ${result.gas_used}`);
    console.log(`VM Used: ${result.vm_status}`);

    //getting the final balances
    const aliceFinalBalance = await aptos.getAccountAPTAmount({
        accountAddress : alice.accountAddress
    })
    console.log(`Alice's final balance: ${aliceFinalBalance}`);

    console.log("Connected to Aptos DEVNET");
}

main().catch(console.error);