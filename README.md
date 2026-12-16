# 水之都 · Water Seven

**[在线试玩](https://flint-z.github.io/Water-Seven/)**　·　**[下载离线版 ZIP（约 85 MB）](https://github.com/flint-Z/Water-Seven/raw/refs/heads/main/release/Water-Seven-V34-Offline.zip)**　·　[本地修改](#本地修改)　·　[使用许可](LICENSE.md)　·　[素材与致谢](CREDITS.md)

> **仅限个人非商业学习和游玩。** 可以在本地修改、调试和练习。flint-Z 保留原创部分的著作权，不授权商用、闭源整合或另行发布原版及修改版。详见[个人学习与游玩许可](LICENSE.md)。

从花窗码头骑上布鲁，沿着水街穿过拱桥。潜入海底看珊瑚，乘海上列车去海湾，最后登上桑尼号，试一次风来炮。

这是用 Three.js 和 WebGL 2 制作的非官方《海贼王》同人网页游戏。推荐用电脑、键盘和新版浏览器，手机触控暂未完整适配。

## 直接玩

- **在线玩**　点上面的在线试玩，首次加载约 79 MB。
- **离线玩**　下载 [release 文件夹里的 ZIP](release/)，解压后双击 **Water-Seven.html**，不需要安装软件或启动服务器。
- GitHub 的 **Code → Download ZIP** 会下载整个开发工程。只想玩游戏，请选上面的离线版。

## 第一次出航

等花窗码头出现，按 **E** 骑上布鲁，按住 **W** 出发，用 **A / D** 转向。按 **P** 打开航线菜单。

| 场景 | 操作 |
| --- | --- |
| 水街骑行 | W / S 前进或后退，A / D 转向，Shift 加速 |
| 水下探索 | U 入水，Q 下潜，空格上浮。回到水面按 U 召回布鲁，再按 E 骑上去 |
| 海上列车 | 按 5 前往车站，E 上车，W 沿过道走，靠窗时按 E 入座 |
| 送别梅利号 | 按 6 前往海湾，按住 W 靠近，再按提示长按 E |
| 桑尼号喷射 | 按 7 登船，按住空格蓄力，松开喷射 |

## 本地修改

下载完整仓库并解压，安装 Node.js 20 或更新版本。在包含 package.json 的目录中打开终端，首次运行以下命令。

~~~sh
npm ci
npm run build
~~~

双击生成的 **dist/Water-Seven.html** 预览。改完文件后再运行一次 `npm run build`，刷新浏览器即可。构建不会覆盖线上版或离线发布包。

### 从哪里改起

| 想改什么 | 对应文件 |
| --- | --- |
| 游戏入口、渲染循环、镜头 | [src/game.js](src/game.js)、[src/world.js](src/world.js) |
| 操作、场景切换和互动 | [src/play.js](src/play.js)、[src/player.js](src/player.js) |
| 街区布局和建筑 | [src/plan.js](src/plan.js)、[src/city.js](src/city.js)、[src/town.js](src/town.js) |
| 水面、海底和落水效果 | [src/lagoon.js](src/lagoon.js)、[src/reef.js](src/reef.js)、[src/splash34.js](src/splash34.js) |
| 列车与船只 | [src/rail.js](src/rail.js)、[src/ships.js](src/ships.js) |
| 网页布局和样式 | [index.html](index.html) 是构建模板，[style.css](style.css) 控制界面外观 |
| 模型与贴图 | [assets/](assets/) 下有 49 个 GLB 和 14 张纹理。[resources.json](resources.json) 记录引用路径 |
| 构建与依赖 | [build.mjs](build.mjs) 生成单文件游戏，package.json 和 package-lock.json 记录依赖版本 |

**替换模型**　例如替换 [assets/ships/sunny.glb](assets/ships/sunny.glb) 后重新构建。若新模型的原点、比例或节点名不同，还需要在 src/ships.js 中调整。

**替换音效**　例如将自有的落水声放到 assets/sound/splash.mp3，重新构建即可。原音效随游戏打包，构建时通过 [audio-map.json](audio-map.json) 从 docs/assets 读取，优先使用同路径的本地替换文件。PCM 的采样率和声道数见 resources.json。

### 发布目录

- [docs/](docs/) 是当前 GitHub Pages 站点。里面的 .bin 是浏览器加载的压缩资源包。构建时需要保留这个目录。
- [release/](release/) 存放可以离线运行的版本。根目录的 index.html 和 docs/index.html 都不适合直接双击试玩。
- dist/ 是本机构建输出，不提交到仓库。

## 素材与致谢

模型、纹理、音效及第三方代码的来源和许可见 [CREDITS.md](CREDITS.md)。其中的 MIT 等许可仅适用于对应的第三方内容。原作角色及相关权利归各自权利人所有。请勿单独分发[効果音ラボ](https://soundeffect-lab.info/agreement/)的音效。
