#!/bin/bash

# Bun + Deepagents 集成测试脚本

set -e

PROJECT_DIR="/Volumes/lianshu/code/lianshu-local/lianshu"
BUN_PATH="$HOME/.bun/bin/bun"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}=== Bun + Deepagents 集成测试 ===${NC}\n"

# 1. 检查 Bun 是否安装
echo -e "${YELLOW}[1/5] 检查 Bun 安装...${NC}"
if [ ! -f "$BUN_PATH" ]; then
    echo -e "${RED}错误: Bun 未安装${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Bun 版本: $($BUN_PATH --version)${NC}\n"

# 2. 检查依赖
echo -e "${YELLOW}[2/5] 检查依赖...${NC}"
cd "$PROJECT_DIR/src/server"
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}安装依赖...${NC}"
    $BUN_PATH install
fi
echo -e "${GREEN}✓ 依赖已安装${NC}\n"

# 3. 构建服务端代码
echo -e "${YELLOW}[3/5] 构建服务端代码...${NC}"
$BUN_PATH build ./index.ts --outfile=../../src-tauri/resources/server-dist.js --target=bun
if [ -f "../../src-tauri/resources/server-dist.js" ]; then
    SIZE=$(du -h "../../src-tauri/resources/server-dist.js" | cut -f1)
    echo -e "${GREEN}✓ 构建成功 (大小: $SIZE)${NC}\n"
else
    echo -e "${RED}✗ 构建失败${NC}"
    exit 1
fi

# 4. 测试服务器启动
echo -e "${YELLOW}[4/5] 测试服务器启动...${NC}"
PORT=31415 $BUN_PATH index.ts &
SERVER_PID=$!
sleep 2

# 检查健康接口
if curl -s http://127.0.0.1:31415/health > /dev/null; then
    echo -e "${GREEN}✓ 服务器启动成功${NC}"
    HEALTH=$(curl -s http://127.0.0.1:31415/health)
    echo -e "  响应: $HEALTH\n"
else
    echo -e "${RED}✗ 服务器启动失败${NC}"
    kill $SERVER_PID 2>/dev/null || true
    exit 1
fi

# 停止服务器
kill $SERVER_PID 2>/dev/null || true
sleep 1

# 5. 检查 Bun 二进制
echo -e "${YELLOW}[5/5] 检查 Bun 二进制...${NC}"
BUN_BINARY="$PROJECT_DIR/src-tauri/binaries/bun-aarch64-apple-darwin"
if [ -f "$BUN_BINARY" ]; then
    SIZE=$(du -h "$BUN_BINARY" | cut -f1)
    echo -e "${GREEN}✓ Bun 二进制已准备 (大小: $SIZE)${NC}\n"
else
    echo -e "${RED}✗ Bun 二进制未找到${NC}"
    exit 1
fi

echo -e "${GREEN}=== 所有测试通过! ===${NC}\n"
echo -e "下一步:"
echo -e "  1. 下载其他平台的 Bun 二进制"
echo -e "  2. 运行 ${YELLOW}npm run tauri dev${NC} 测试 Tauri 集成"
echo -e "  3. 在前端调用 ${YELLOW}startAgentServer()${NC} 启动服务器"
