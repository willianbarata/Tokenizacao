'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Web3 from 'web3';
import TokenizationContractInfo from '../../lib/RealEstateTokenization.json'; 
import TokenContractInfo from '../../lib/PropertyToken.json'; 

const tokenizationContractAddress = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512'; 
const tokenContractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3'; 

// Static property data for the UI
const propertyData = {
    investmentPrice: 850000, // USD
    monthlyIncome: 520, // USD
    appreciation: 4.5, // %
    minInvestment: 10, // USD
    totalTokens: 85000,
    tokenPrice: 10 // USD
};

export default function Home() {
    const [web3, setWeb3] = useState<Web3 | null>(null);
    const [account, setAccount] = useState<string | null>(null);
    const [contracts, setContracts] = useState<any>({ tokenization: null, token: null });
    const [contractState, setContractState] = useState({
        totalRaisedUsd: 0,
        ethUsdPrice: 2000,
        userTokenBalance: 0
    });
    const [investAmountUsd, setInvestAmountUsd] = useState<string>('10');
    const [message, setMessage] = useState('');

    const connectWallet = async () => {
        if (typeof window.ethereum !== 'undefined') {
            try {
                const web3Instance = new Web3(window.ethereum);
                setWeb3(web3Instance);
                const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
                setAccount(accounts[0]);
                const tokenization = new web3Instance.eth.Contract(TokenizationContractInfo.abi, tokenizationContractAddress);
                const token = new web3Instance.eth.Contract(TokenContractInfo.abi, tokenContractAddress);
                setContracts({ tokenization, token });
            } catch (error) {
                setMessage('Failed to connect wallet.');
            }
        } else {
            setMessage('MetaMask not detected.');
        }
    };
    
    const getContractData = useCallback(async (web3Instance: Web3, currentContracts: any, currentAccount: string) => {
        try {
            const raisedCents = await currentContracts.tokenization.methods.totalRaisedInUsdCents().call();
            const ethPrice = await currentContracts.tokenization.methods.ethUsdPrice().call();
            const balance = await currentContracts.token.methods.balanceOf(currentAccount).call();
            setContractState({
                totalRaisedUsd: Number(raisedCents) / 100,
                ethUsdPrice: Number(ethPrice),
                userTokenBalance: Number(balance)
            });
        } catch (error) {
            setMessage("Error loading contract data.");
        }
    }, []);


    useEffect(() => {
        if (web3 && contracts.tokenization && account) {
            getContractData(web3, contracts, account);
        }
    }, [web3, contracts, account, getContractData]);

    const { ethNeeded, tokensToReceive } = useMemo(() => {
        const amount = parseFloat(investAmountUsd) || 0;
        if (amount < propertyData.minInvestment) return { ethNeeded: '0', tokensToReceive: 0 };
        
        const tokens = amount / propertyData.tokenPrice;
        const eth = amount / contractState.ethUsdPrice;
        return {
            ethNeeded: eth.toFixed(8),
            tokensToReceive: Math.floor(tokens)
        };
    }, [investAmountUsd, contractState.ethUsdPrice]);
    
    const handleInvest = async () => {
        if (contracts.tokenization && account && web3) {
            try {
                setMessage("Preparing transaction... please approve in MetaMask.");
                const ethInWei = web3.utils.toWei(ethNeeded, 'ether');
                await contracts.tokenization.methods.buyTokens().send({ from: account, value: ethInWei });
                setMessage(`Investment of $${investAmountUsd} successful!`);
                await getContractData(web3, contracts, account);
            } catch (error: any) {
                setMessage(`Transaction failed: ${error.message}`);
            }
        }
    };
    
    const fundingProgress = (contractState.totalRaisedUsd / propertyData.investmentPrice) * 100;
    const availableTokens = propertyData.totalTokens - (contractState.totalRaisedUsd / propertyData.tokenPrice);

    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gray-900 text-white font-sans">
        <div className="w-full max-w-4xl bg-gray-800 p-8 rounded-lg shadow-xl">
          <h1 className="text-4xl font-bold mb-6 text-center text-blue-400">Real Estate Tokenization</h1>
          
          <div className="grid md:grid-cols-3 gap-6 mb-8 text-center">
            <div className="bg-gray-700 p-4 rounded-lg">
                <p className="text-sm text-gray-400">Property Price</p>
                <p className="text-2xl font-bold">${propertyData.investmentPrice.toLocaleString()}</p>
            </div>
            <div className="bg-gray-700 p-4 rounded-lg">
                <p className="text-sm text-gray-400">Estimated Monthly Income</p>
                <p className="text-2xl font-bold">${propertyData.monthlyIncome.toLocaleString()}</p>
            </div>
            <div className="bg-gray-700 p-4 rounded-lg">
                <p className="text-sm text-gray-400">Annual Appreciation</p>
                <p className="text-2xl font-bold">{propertyData.appreciation}%</p>
            </div>
          </div>

          <div className="bg-gray-700 p-6 rounded-lg mb-6">
            <h2 className="font-bold text-lg">Funding Progress ({fundingProgress.toFixed(2)}%)</h2>
            <div className="w-full bg-gray-600 rounded-full h-4 mt-2">
                <div className="bg-blue-500 h-4 rounded-full" style={{ width: `${fundingProgress}%` }}></div>
            </div>
            <div className="flex justify-between mt-2 text-sm">
                <span>${contractState.totalRaisedUsd.toLocaleString()}</span>
                <span>${propertyData.investmentPrice.toLocaleString()}</span>
            </div>
            <p className="text-center mt-2">Available Tokens: {Math.round(availableTokens).toLocaleString()} / {propertyData.totalTokens.toLocaleString()}</p>
          </div>

          {!account ? (
            <button onClick={connectWallet} className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg text-xl">
                Connect Wallet to Invest
            </button>
          ) : (
            <div className="bg-gray-700 p-6 rounded-lg">
                <h2 className="text-xl font-bold text-center mb-4">Make Your Investment</h2>
                <p className="text-center text-sm mb-4">Your token balance: {contractState.userTokenBalance} RET</p>
                <div className="flex flex-col md:flex-row items-center gap-4">
                    <div className="flex-1 w-full">
                        <label className="text-sm">Amount in USD ($)</label>
                        <input 
                            type="number" 
                            value={investAmountUsd}
                            onChange={(e) => setInvestAmountUsd(e.target.value)}
                            className="w-full p-2 rounded bg-gray-800 border border-gray-600"
                            placeholder={`Minimum $${propertyData.minInvestment}`}
                        />
                    </div>
                    <div className="text-center font-bold text-2xl">→</div>
                    <div className="flex-1 w-full text-center bg-gray-800 p-3 rounded">
                        <p className="text-sm text-gray-400">You receive</p>
                        <p>{tokensToReceive} Tokens</p>
                        <p className="text-sm text-gray-400">~{ethNeeded} ETH</p>
                    </div>
                    <button 
                        onClick={handleInvest} 
                        disabled={parseFloat(investAmountUsd) < propertyData.minInvestment}
                        className="w-full md:w-auto bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg disabled:bg-gray-600 disabled:cursor-not-allowed">
                        Invest Now
                    </button>
                </div>
            </div>
          )}
          {message && <p className="mt-4 text-center text-yellow-300 bg-gray-700 p-3 rounded">{message}</p>}
        </div>
      </main>
    );
}