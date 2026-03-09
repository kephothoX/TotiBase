#!/bin/bash
# ==========================================================================
# CRE Workflows - Comprehensive Test Script
# ==========================================================================
# This script tests all TOTIBASE CRE workflows

set -e  # Exit on error

echo "🚀 TOTIBASE CRE Workflows - Test Suite"
echo "========================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Function to run a test
run_test() {
    local workflow_name=$1
    local workflow_path=$2
    local test_description=$3
    local payload=$4

    echo -e "${YELLOW}Testing: $test_description${NC}"
    echo "Workflow: $workflow_name"
    echo "Path: $workflow_path"
    echo ""

    if [ -n "$payload" ]; then
        # HTTP-triggered workflow with payload
        if cre workflow simulate "$workflow_path" --target local-simulation --http-payload "$payload" 2>&1 | tee /tmp/cre_test.log; then
            echo -e "${GREEN}✅ PASSED: $test_description${NC}"
            ((TESTS_PASSED++))
        else
            echo -e "${RED}❌ FAILED: $test_description${NC}"
            ((TESTS_FAILED++))
        fi
    else
        # Cron or EVM-triggered workflow (no payload)
        if cre workflow simulate "$workflow_path" --target local-simulation 2>&1 | tee /tmp/cre_test.log; then
            echo -e "${GREEN}✅ PASSED: $test_description${NC}"
            ((TESTS_PASSED++))
        else
            echo -e "${RED}❌ FAILED: $test_description${NC}"
            ((TESTS_FAILED++))
        fi
    fi

    echo ""
    echo "----------------------------------------"
    echo ""
}

# ==========================================================================
# Test 1: Agent Executor Workflow
# ==========================================================================
echo "📝 Test Suite 1: Agent Executor (HTTP-triggered)"
echo ""

run_test \
    "agent-executor" \
    "workflows/agent-executor" \
    "Agent Executor - Basic Task" \
    '{"agentId":"test-001","taskInput":"Hello, test the workflow","paymentId":"pay-001"}'

run_test \
    "agent-executor" \
    "workflows/agent-executor" \
    "Agent Executor - Data Analysis Task" \
    '{"agentId":"analyst-001","taskInput":"Analyze this data: [1,5,3,8,2,9,4,7,6]","paymentId":"pay-002","userId":"user-123"}'

run_test \
    "agent-executor" \
    "workflows/agent-executor" \
    "Agent Executor - Long Task" \
    '{"agentId":"writer-001","taskInput":"Write a short paragraph about blockchain technology","paymentId":"pay-003"}'

# ==========================================================================
# Test 2: Payment Processor Workflow
# ==========================================================================
echo "📝 Test Suite 2: Payment Processor (EVM log-triggered)"
echo ""
echo -e "${YELLOW}Note: Payment processor requires actual transaction hash${NC}"
echo "Skipping automated test - requires deployed contract and real transaction"
echo ""

# Uncomment and add real tx hash to test:
# run_test \
#     "payment-processor" \
#     "workflows/payment-processor" \
#     "Payment Processor - Process Payment Event" \
#     ""  # Will prompt for tx hash interactively

# ==========================================================================
# Test 3: Reputation Updater Workflow
# ==========================================================================
echo "📝 Test Suite 3: Reputation Updater (Cron-triggered)"
echo ""

run_test \
    "reputation-updater" \
    "workflows/reputation-updater" \
    "Reputation Updater - Daily Update" \
    ""  # No payload for cron-triggered

# ==========================================================================
# Test Summary
# ==========================================================================
echo ""
echo "========================================"
echo "📊 Test Summary"
echo "========================================"
echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"
echo "Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}❌ Some tests failed. Check the output above.${NC}"
    exit 1
fi
