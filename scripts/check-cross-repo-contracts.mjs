import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const root=process.cwd();
const lock=JSON.parse(readFileSync(resolve(root,"contracts/sources.lock.json"),"utf8"));
const registry=JSON.parse(readFileSync(resolve(root,"contracts/registry/services.json"),"utf8"));
const mediaAuthority=JSON.parse(readFileSync(resolve(root,"contracts/registry/six-repository-media-authority.json"),"utf8"));
const expected={
 main:"Trendyzima/blogger-and-GitHub-",
 flutter:"Trendyzima/testagram-flutter-client-",
 api:"Trendyzima/testagram-api",
 actionsRank:"Trendyzima/actions-rank",
 federation:"Trendyzima/federation",
 cdn:"Trendyzima/cdn-"
};
const fail=[];
const check=(condition,message)=>{if(!condition)fail.push(message)};
const source=(key,path)=>readFileSync(resolve(root,lock.repositories[key].checkoutPath,path),"utf8");
const has=(text,needle)=>text.includes(needle);

check(lock.schemaVersion===2,"sources.lock.json must use schemaVersion 2");
check(lock.sourceMode==="candidate-review","source lock must identify candidate-review pins");
check(Object.keys(lock.repositories).sort().join(",")===Object.keys(expected).sort().join(","),"source lock must contain exactly six repositories");
for(const [key,name] of Object.entries(expected)){
 const row=lock.repositories[key];
 if(!row){fail.push("missing source lock row "+key);continue;}
 check(row.fullName===name,key+" repository owner/name mismatch");
 check(/^[0-9a-f]{40}$/.test(row.ref||""),key+" must use an immutable 40-character commit SHA");
 const checkout=resolve(root,row.checkoutPath);
 check(existsSync(checkout),key+" checkout missing: "+row.checkoutPath);
 if(existsSync(checkout)){
  for(const path of row.sourcePaths||[])check(existsSync(resolve(checkout,path)),key+" pinned source path missing: "+path);
 }
}
check(registry.services.length===6,"service registry must contain exactly six repositories");
const registryNames=registry.services.map(x=>x.repository).sort();
check(registryNames.join(",")===Object.values(expected).sort().join(","),"service registry must name exactly the six owner-approved repositories");
check(mediaAuthority.runtime_authority===expected.main,"Main must be the sole runtime authority");
check(mediaAuthority.canonical_public_media_binary_host==="Blogger","Blogger must be the canonical binary host");
check(mediaAuthority.media_bytes_in_d1===false,"D1 must never store media bytes");
check(mediaAuthority.repositories[expected.cdn].includes("compatibility"),"CDN must remain compatibility-only");
check(mediaAuthority.repositories[expected.api].includes("not a runtime"),"API repository must remain contract-only");

const mainDoc=source("main","docs/SIX_REPOSITORY_INTEGRATION.md");
const mainWorker=source("main","worker/index.ts");
const mainClassifier=source("main","worker/video-classification.ts");
const mainWeb=source("main","src/main.tsx");
const mainBlogger=source("main","src/blogger.ts");
check(has(mainDoc,"sole Testagram product runtime")&&has(mainDoc,"Blogger is the canonical binary host")&&has(mainDoc,"D1 stores metadata only"),"Main integration document must declare sole runtime and Blogger ownership");
const publicVideosStart=mainWorker.indexOf('if(p==="/api/public/videos"&&r.method==="GET"){');
const publicVideosEnd=mainWorker.indexOf('if(p==="/api/public/blogger-video"',publicVideosStart);
check(publicVideosStart>=0&&publicVideosEnd>publicVideosStart,"Main must expose the public Blogger video feed and playback resolver");
const publicVideos=mainWorker.slice(publicVideosStart,publicVideosEnd);
check(has(publicVideos,"blogger_public_posts")&&has(publicVideos,'provider:"blogger"'),"Main public native video feed must serialize Blogger posts only");
check(!has(publicVideos,"youtube_public_videos")&&!has(publicVideos,"'youtube' AS provider"),"Main public native video feed must not depend on YouTube");
check(has(mainWorker,'p==="/api/youtube/uploads"')&&has(mainWorker,"supported:false},410"),"Testagram-authored YouTube upload endpoint must return HTTP 410");
check(has(mainClassifier,"video.g?token=")&&has(mainClassifier,"blogger.googleusercontent.com")&&!has(mainClassifier,"youtube.com"),"Canonical video classification must accept Blogger and reject external hosts");
check(has(mainBlogger,'post.provider==="blogger"&&isBloggerHostedVideoUrl(post.video)'),"web Reels must filter to verified Blogger URLs");
check(has(mainWeb,"BloggerMediaPicker")&&!has(mainWeb,"YouTubeVideoUploader")&&!has(mainWeb,"compose-youtube-secondary"),"composer must use the shared Blogger picker and have no YouTube uploader");

const flutterDoc=source("flutter","docs/SIX_REPOSITORY_INTEGRATION.md");
const flutterShell=source("flutter","lib/app/main_shell.dart");
const flutterPlayer=source("flutter","lib/features/video/blogger_video_feed_screen.dart");
const flutterPubspec=source("flutter","pubspec.yaml");
check(has(flutterDoc,"only the Cloudflare Worker"),"Flutter must use only Main's Cloudflare Worker");
check(has(flutterShell,"BloggerVideoFeedScreen")&&!has(flutterShell,"video_feed_screen.dart"),"Flutter main navigation must route to BloggerVideoFeedScreen");
check(has(flutterPlayer,"video_player")&&has(flutterPlayer,"WebViewWidget")&&has(flutterPlayer,"rangeVerified"),"Flutter must use native video playback and the Blogger token-player fallback");
check(has(flutterPlayer,"youtube.com")&&has(flutterPlayer,"blogger.com/video.g"),"Flutter must block YouTube and preserve Blogger native player URLs");
check(has(flutterPubspec,"webview_flutter"),"Flutter must declare its constrained Blogger WebView dependency");

const apiDoc=source("api","docs/SIX_REPOSITORY_INTEGRATION.md");
const apiOpenApi=source("api","contracts/openapi/main-worker-media-v1.yaml");
check(has(apiDoc,"contract")&&has(apiDoc,"Blogger"),"API repository must document the Blogger media contract");
check(has(apiOpenApi,"/api/public/videos:")&&has(apiOpenApi,"/api/public/blogger-video:")&&has(apiOpenApi,"/api/media/upload-session:"),"Main Worker media OpenAPI must include shared feed, playback and upload lifecycle routes");
check(has(apiOpenApi,"/api/youtube/uploads:")&&has(apiOpenApi,"deprecated: true")&&has(apiOpenApi,'"410"'),"OpenAPI must explicitly mark the retired YouTube upload route as deprecated with a 410 response");
for(const file of ["blogger-media-asset-v1.schema.json","blogger-media-upload-session-v1.schema.json","blogger-media-upload-status-v1.schema.json","blogger-video-playback-v1.schema.json"]){
 const path=resolve(root,lock.repositories.api.checkoutPath,"contracts/schemas",file);
 try{JSON.parse(readFileSync(path,"utf8"));}catch{fail.push("API schema is not valid JSON: "+file);}
}
const playback=JSON.parse(readFileSync(resolve(root,lock.repositories.api.checkoutPath,"contracts/schemas/blogger-video-playback-v1.schema.json"),"utf8"));
check(playback.required.includes("rangeVerified")&&playback.properties.playerMode.enum.includes("native")&&playback.properties.playerMode.enum.includes("blogger_native"),"API playback schema must distinguish range-verified and Blogger-native player modes");

const rankDoc=source("actionsRank","docs/SIX_REPOSITORY_INTEGRATION.md");
const rankContract=JSON.parse(source("actionsRank","integration-contract.json"));
check(has(rankDoc,"six")&&rankContract.contract_version>=86,"Actions Rank must validate version 86 six-repository contract");
check(rankContract.media_storage_authority.canonical_binary_host==="Blogger"&&rankContract.media_storage_authority.worker_proxy_bytes===false,"Actions Rank must prohibit a competing media origin or byte proxy");
check(rankContract.dual_provider_video_policy.providers.join(",")==="blogger"&&rankContract.dual_provider_video_policy.youtube_upload.includes("Disabled"),"Actions Rank native video policy must be Blogger-only");

const federationDoc=source("federation","docs/SIX_REPOSITORY_INTEGRATION.md");
const federationContract=source("federation","INTEGRATION_CONTRACT.md");
check(has(federationDoc,"never fetches, copies, transforms")&&has(federationContract,"Blogger"),"Federation must export references only and never copy media bytes");
const cdnDoc=source("cdn","docs/SIX_REPOSITORY_INTEGRATION.md");
const cdnReadme=source("cdn","README.md");
check(has(cdnDoc,"compatibility tooling only")&&has(cdnReadme,"not a deployed Testagram media service"),"CDN repository must remain compatibility-only");

if(fail.length){
 for(const message of fail)console.error("FAIL:",message);
 process.exitCode=1;
}else{
 console.log("PASS: six-repository immutable pins, Blogger canonical media, native video playback and no-YouTube upload dependency");
}
