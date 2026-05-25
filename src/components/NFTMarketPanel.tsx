import { useState } from 'react'
import { formatEther, zeroAddress } from 'viem'
import { useNFTMarketActions } from '../hooks/useNFTMarketActions'
import { useNFTMarketListing } from '../hooks/useNFTMarketListing'
import { NFT_MARKET_ADDRESS, nftMarketChainId } from '../lib/contracts'
import { parseTokenAmount, parseTokenId } from '../lib/parseInput'

function shortenAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

const actionLabels: Record<string, string> = {
  list: '上架中…',
  delist: '下架中…',
  buyNFT: '购买中…',
  approveNft: '授权 NFT 中…',
  approveToken: '授权 TOKEN 中…',
}

type Props = {
  isConnected: boolean
  address: `0x${string}` | undefined
}

export function NFTMarketPanel({ isConnected, address }: Props) {
  const [tokenIdInput, setTokenIdInput] = useState('')
  const [queryTokenId, setQueryTokenId] = useState<bigint | undefined>()
  const [listTokenId, setListTokenId] = useState('')
  const [listPrice, setListPrice] = useState('')
  const [delistTokenId, setDelistTokenId] = useState('')
  const [buyTokenId, setBuyTokenId] = useState('')
  const [txError, setTxError] = useState<string | null>(null)
  const [txSuccess, setTxSuccess] = useState<string | null>(null)

  const buyTokenIdParsed = parseTokenId(buyTokenId)

  const {
    data: listing,
    isLoading: isListingLoading,
    isError: isListingError,
    error: listingError,
    refetch: refetchListing,
  } = useNFTMarketListing(queryTokenId)

  const { data: buyListing, refetch: refetchBuyListing } =
    useNFTMarketListing(buyTokenIdParsed)

  const {
    list,
    delist,
    buyNFT,
    pendingAction,
    isPending,
    lastTxHash,
    isNftApproved,
    refetchApprovals,
  } = useNFTMarketActions(address)

  const isListed =
    listing !== undefined &&
    listing.seller.toLowerCase() !== zeroAddress.toLowerCase()

  const isBuyListed =
    buyListing !== undefined &&
    buyListing.seller.toLowerCase() !== zeroAddress.toLowerCase()

  const handleQueryListing = () => {
    setQueryTokenId(parseTokenId(tokenIdInput))
  }

  const runAction = async (action: () => Promise<`0x${string}`>) => {
    setTxError(null)
    setTxSuccess(null)
    try {
      const hash = await action()
      setTxSuccess(hash)
      refetchApprovals()
      void refetchListing()
      void refetchBuyListing()
    } catch (err) {
      setTxError(err instanceof Error ? err.message : '交易失败')
    }
  }

  const handleList = () => {
    const tokenId = parseTokenId(listTokenId)
    const price = parseTokenAmount(listPrice)
    if (tokenId === undefined || price === undefined) {
      setTxError('请填写有效的 Token ID 和价格')
      return
    }
    void runAction(() => list(tokenId, price))
  }

  const handleDelist = () => {
    const tokenId = parseTokenId(delistTokenId)
    if (tokenId === undefined) {
      setTxError('请填写有效的 Token ID')
      return
    }
    void runAction(() => delist(tokenId))
  }

  const handleBuy = () => {
    const tokenId = parseTokenId(buyTokenId)
    if (tokenId === undefined) {
      setTxError('请填写有效的 Token ID')
      return
    }
    if (!isBuyListed) {
      setTxError('该 Token 未上架，无法购买')
      return
    }
    void runAction(() => buyNFT(tokenId, buyListing!.price))
  }

  const explorerBase = 'https://sepolia.etherscan.io'

  return (
    <section className="market-section">
      <h2 className="section-title">NFTMarket</h2>
      <p className="section-desc">
        合约{' '}
        <a
          href={`${explorerBase}/address/${NFT_MARKET_ADDRESS}#code`}
          target="_blank"
          rel="noreferrer"
        >
          {shortenAddress(NFT_MARKET_ADDRESS)}
        </a>
        ，Sepolia Chain ID {nftMarketChainId}
      </p>

      {!isConnected && (
        <p className="listing-hint">连接钱包后可上架、下架与购买 NFT</p>
      )}

      {isConnected && (
        <p className="listing-hint">
          NFT 授权市场：{isNftApproved ? '已授权' : '未授权（上架时会自动授权）'}
        </p>
      )}

      <div className="action-block">
        <h3 className="action-title">查询挂牌 listings</h3>
        <div className="listing-input-row">
          <input
            type="text"
            inputMode="numeric"
            placeholder="Token ID"
            value={tokenIdInput}
            onChange={(e) => setTokenIdInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleQueryListing()
            }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleQueryListing}
          >
            查询
          </button>
        </div>

        {queryTokenId === undefined ? (
          <p className="listing-hint">输入 Token ID 后点击查询</p>
        ) : isListingLoading ? (
          <p className="listing-hint">加载中…</p>
        ) : isListingError ? (
          <div className="alert alert-error">
            读取失败：{listingError?.message ?? '未知错误'}
          </div>
        ) : isListed ? (
          <div className="listing-result">
            <div className="row">
              <span className="label">Token ID</span>
              <span className="value">{queryTokenId.toString()}</span>
            </div>
            <div className="row">
              <span className="label">Seller</span>
              <code className="value address-full">{listing.seller}</code>
            </div>
            <div className="row">
              <span className="label">Price (TOKEN)</span>
              <span className="value">{formatEther(listing.price)}</span>
            </div>
            <button
              type="button"
              className="btn btn-outline listing-refresh"
              onClick={() => void refetchListing()}
            >
              刷新
            </button>
          </div>
        ) : (
          <p className="listing-hint">
            Token #{queryTokenId.toString()} 未上架
          </p>
        )}
      </div>

      <div className="action-block">
        <h3 className="action-title">上架 list</h3>
        <p className="action-desc">需拥有 NFT；首次上架会自动 setApprovalForAll</p>
        <div className="form-grid">
          <input
            type="text"
            inputMode="numeric"
            placeholder="Token ID"
            value={listTokenId}
            onChange={(e) => setListTokenId(e.target.value)}
            disabled={!isConnected || isPending}
          />
          <input
            type="text"
            inputMode="decimal"
            placeholder="价格 (TOKEN)"
            value={listPrice}
            onChange={(e) => setListPrice(e.target.value)}
            disabled={!isConnected || isPending}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!isConnected || isPending}
          onClick={handleList}
        >
          {pendingAction === 'list' || pendingAction === 'approveNft'
            ? actionLabels[pendingAction]
            : '上架'}
        </button>
      </div>

      <div className="action-block">
        <h3 className="action-title">下架 delist</h3>
        <p className="action-desc">仅挂牌卖家可操作</p>
        <div className="listing-input-row">
          <input
            type="text"
            inputMode="numeric"
            placeholder="Token ID"
            value={delistTokenId}
            onChange={(e) => setDelistTokenId(e.target.value)}
            disabled={!isConnected || isPending}
          />
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!isConnected || isPending}
            onClick={handleDelist}
          >
            {pendingAction === 'delist' ? actionLabels.delist : '下架'}
          </button>
        </div>
      </div>

      <div className="action-block">
        <h3 className="action-title">购买 buyNFT</h3>
        <p className="action-desc">
          输入 Token ID 后购买；价格自动读取挂牌价，TOKEN 不足时会先 approve
        </p>
        <div className="listing-input-row">
          <input
            type="text"
            inputMode="numeric"
            placeholder="Token ID"
            value={buyTokenId}
            onChange={(e) => setBuyTokenId(e.target.value)}
            disabled={!isConnected || isPending}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={!isConnected || isPending}
            onClick={handleBuy}
          >
            {pendingAction === 'buyNFT' || pendingAction === 'approveToken'
              ? actionLabels[pendingAction]
              : '购买'}
          </button>
        </div>
        {buyTokenIdParsed !== undefined && isBuyListed && (
          <p className="listing-hint">
            当前挂牌价：{formatEther(buyListing.price)} TOKEN
          </p>
        )}
      </div>

      {txError && <div className="alert alert-error">{txError}</div>}

      {(txSuccess || lastTxHash) && (
        <div className="alert alert-success">
          交易成功{' '}
          <a
            href={`${explorerBase}/tx/${txSuccess ?? lastTxHash}`}
            target="_blank"
            rel="noreferrer"
          >
            查看 Etherscan
          </a>
        </div>
      )}
    </section>
  )
}
