import { Button, Card, List, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';

type Choice = 'Keo' | 'Bua' | 'Bao';

type RoundResult = {
	player: Choice;
	computer: Choice;
	result: 'win' | 'lose' | 'draw';
};

const choices: Choice[] = ['Keo', 'Bua', 'Bao'];

const getResult = (player: Choice, computer: Choice): RoundResult['result'] => {
	if (player === computer) {
		return 'draw';
	}
	if (
		(player === 'Keo' && computer === 'Bao') ||
		(player === 'Bua' && computer === 'Keo') ||
		(player === 'Bao' && computer === 'Bua')
	) {
		return 'win';
	}
	return 'lose';
};

const getResultLabel = (result: RoundResult['result']) => {
	if (result === 'win') return 'Thắng';
	if (result === 'lose') return 'Thua';
	return 'Hòa';
};

const getResultColor = (result: RoundResult['result']) => {
	if (result === 'win') return 'green';
	if (result === 'lose') return 'red';
	return 'gold';
};

const toLabel = (choice: Choice) => {
	if (choice === 'Keo') return 'Kéo';
	if (choice === 'Bua') return 'Búa';
	return 'Bao';
};

const RockPaperScissors = () => {
	const [history, setHistory] = useState<RoundResult[]>([]);

	const handlePlay = (playerChoice: Choice) => {
		const computerChoice = choices[Math.floor(Math.random() * choices.length)];
		const result = getResult(playerChoice, computerChoice);
		setHistory((prev) => [{ player: playerChoice, computer: computerChoice, result }, ...prev]);
	};

	const stats = useMemo(() => {
		const wins = history.filter((item) => item.result === 'win').length;
		const losses = history.filter((item) => item.result === 'lose').length;
		const draws = history.filter((item) => item.result === 'draw').length;
		return { wins, losses, draws };
	}, [history]);

	return (
		<Card title='Bài 1 - Trò chơi Oẳn Tù Tì'>
			<Space direction='vertical' size={16} style={{ width: '100%' }}>
				<Space>
					<Button type='primary' onClick={() => handlePlay('Keo')}>
						Kéo
					</Button>
					<Button type='primary' onClick={() => handlePlay('Bua')}>
						Búa
					</Button>
					<Button type='primary' onClick={() => handlePlay('Bao')}>
						Bao
					</Button>
					<Button onClick={() => setHistory([])}>Xóa lịch sử</Button>
				</Space>

				<Space>
					<Tag color='green'>Thắng: {stats.wins}</Tag>
					<Tag color='red'>Thua: {stats.losses}</Tag>
					<Tag color='gold'>Hòa: {stats.draws}</Tag>
				</Space>

				<List
					header='Lịch sử ván đấu'
					dataSource={history}
					locale={{ emptyText: 'Chưa có ván nào' }}
					renderItem={(item, index) => (
						<List.Item>
							<Space>
								<Typography.Text>Ván {history.length - index}:</Typography.Text>
								<Tag color='blue'>Bạn: {toLabel(item.player)}</Tag>
								<Tag color='purple'>Máy: {toLabel(item.computer)}</Tag>
								<Tag color={getResultColor(item.result)}>{getResultLabel(item.result)}</Tag>
							</Space>
						</List.Item>
					)}
				/>
			</Space>
		</Card>
	);
};

export default RockPaperScissors;
